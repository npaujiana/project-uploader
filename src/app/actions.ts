"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { MAX_FILE_MB, MAX_FILES } from "@/lib/config";
import { db } from "@/lib/db";
import { members, submissions } from "@/lib/schema";
import {
  hashPassword,
  ID_CHARS,
  PASS_CHARS,
  randomCode,
  safeEqual,
  sniffImage,
  verifyPassword,
} from "@/lib/security";
import { clearSession, createSession, getSession, requireAdmin } from "@/lib/session";
import { putFile } from "@/lib/storage";

export type FormState = { error?: string } | undefined;
export type Credential = { username: string; password: string };
export type CreateState = { error?: string; created?: Credential[] } | undefined;

const field = (fd: FormData, name: string, max: number) => String(fd.get(name) ?? "").trim().slice(0, max);

// ---------- auth ----------

export async function memberLogin(_: FormState, fd: FormData): Promise<FormState> {
  const username = field(fd, "username", 32).toUpperCase();
  const password = String(fd.get("password") ?? "");
  const member = await db.select().from(members).where(eq(members.username, username)).get();
  if (!member || !(await verifyPassword(password, member.passwordHash))) {
    return { error: "User ID atau password salah." };
  }
  if (member.usedAt) return { error: "User ID ini sudah digunakan dan tidak berlaku lagi." };
  await createSession({ role: "member", mid: member.id });
  redirect("/form");
}

export async function adminLogin(_: FormState, fd: FormData): Promise<FormState> {
  const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD) return { error: "Akun admin belum dikonfigurasi di server." };
  // evaluate both comparisons so timing does not reveal which one failed
  const userOk = safeEqual(field(fd, "username", 64), ADMIN_USERNAME);
  const passOk = safeEqual(String(fd.get("password") ?? ""), ADMIN_PASSWORD);
  if (!userOk || !passOk) return { error: "Username atau password salah." };
  await createSession({ role: "admin" });
  redirect("/admin");
}

export async function logout(): Promise<void> {
  const session = await getSession();
  await clearSession();
  redirect(session?.role === "admin" ? "/admin/login" : "/");
}

// ---------- member ----------

export async function submitForm(_: FormState, fd: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") redirect("/");
  const member = await db.select().from(members).where(eq(members.id, session.mid)).get();
  if (!member || member.usedAt) {
    await clearSession();
    return { error: "User ID ini sudah tidak berlaku. Silakan hubungi admin." };
  }

  const fullName = field(fd, "fullName", 100);
  const phone = field(fd, "phone", 20);
  const note = field(fd, "note", 2000);
  if (!fullName) return { error: "Nama lengkap wajib diisi." };
  if (!/^\+?[0-9][0-9\s-]{7,18}$/.test(phone)) return { error: "Nomor HP tidak valid." };

  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Unggah minimal 1 gambar." };
  if (files.length > MAX_FILES) return { error: `Maksimal ${MAX_FILES} gambar.` };

  const uploads: { key: string; bytes: Uint8Array }[] = [];
  for (const file of files) {
    if (file.size > MAX_FILE_MB * 1024 * 1024) return { error: `Ukuran tiap gambar maksimal ${MAX_FILE_MB} MB.` };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = sniffImage(bytes);
    if (!ext) return { error: `"${file.name}" bukan gambar JPG, PNG, atau WEBP.` };
    uploads.push({ key: `${randomUUID()}.${ext}`, bytes });
  }

  try {
    await Promise.all(uploads.map((u) => putFile(u.key, u.bytes)));
  } catch (err) {
    console.error("upload failed", err);
    return { error: "Gagal mengunggah gambar. Coba lagi." };
  }

  try {
    // atomic: the submission and burning the User ID succeed or fail together
    await db.batch([
      db.insert(submissions).values({
        id: randomUUID(),
        memberId: member.id,
        fullName,
        phone,
        note: note || null,
        images: uploads.map((u) => u.key),
      }),
      db
        .update(members)
        .set({ usedAt: new Date() })
        .where(and(eq(members.id, member.id), isNull(members.usedAt))),
    ]);
  } catch (err) {
    // ponytail: uploaded files are orphaned here (only on a double-submit race); add a bucket lifecycle rule if it matters
    console.error("submit failed", err);
    await clearSession();
    return { error: "Data untuk User ID ini sudah pernah dikirim." };
  }

  await clearSession();
  redirect("/selesai");
}

// ---------- admin ----------

export async function createMembers(_: CreateState, fd: FormData): Promise<CreateState> {
  await requireAdmin();
  const count = Math.trunc(Number(fd.get("count")));
  if (!(count >= 1 && count <= 100)) return { error: "Jumlah harus 1–100." };
  const label = field(fd, "label", 100) || null;

  const created: Credential[] = Array.from({ length: count }, () => ({
    username: randomCode(8, ID_CHARS),
    password: randomCode(10, PASS_CHARS),
  }));
  try {
    await db.insert(members).values(
      await Promise.all(
        created.map(async (c) => ({
          id: randomUUID(),
          username: c.username,
          passwordHash: await hashPassword(c.password),
          label,
        })),
      ),
    );
  } catch (err) {
    // ponytail: 31^8 IDs, a collision is ~impossible; the unique constraint catches it anyway
    console.error("create members failed", err);
    return { error: "Gagal membuat User ID. Coba lagi." };
  }
  revalidatePath("/admin/members");
  return { created };
}

export async function deleteMember(fd: FormData): Promise<void> {
  await requireAdmin();
  // only unused IDs can be revoked; used ones are tied to a submission
  await db.delete(members).where(and(eq(members.id, String(fd.get("id"))), isNull(members.usedAt)));
  revalidatePath("/admin/members");
}
