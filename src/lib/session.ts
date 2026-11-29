import "server-only";
import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { members } from "./schema";

export type Session = { role: "admin" } | { role: "member"; mid: string };

const COOKIE = "session";

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (min 32 characters)");
  return new TextEncoder().encode(s);
}

export async function createSession(session: Session): Promise<void> {
  const maxAge = session.role === "admin" ? 8 * 3600 : 3600;
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${maxAge}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.role === "admin") return { role: "admin" };
    if (payload.role === "member" && typeof payload.mid === "string") return { role: "member", mid: payload.mid };
  } catch {}
  return null;
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function requireAdmin(): Promise<void> {
  if ((await getSession())?.role !== "admin") redirect("/admin/login");
}

/** Member session that is still valid: the User ID exists and has not been used yet. */
export async function requireMember() {
  const session = await getSession();
  if (session?.role !== "member") redirect("/");
  const member = await db.select().from(members).where(eq(members.id, session.mid)).get();
  if (!member || member.usedAt) redirect("/");
  return member;
}
