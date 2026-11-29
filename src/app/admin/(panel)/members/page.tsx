import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { formatDate } from "@/lib/config";
import { db } from "@/lib/db";
import { members } from "@/lib/schema";
import { requireAdmin } from "@/lib/session";
import { deleteMember } from "../../../actions";
import { CreateMembersForm } from "./create-form";

export default function MembersPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
        <h1 className="text-lg font-semibold text-slate-900">Buat User ID</h1>
        <p className="mb-5 mt-1 text-sm text-slate-500">
          User ID &amp; password dibuat otomatis. Password hanya ditampilkan sekali — salin sebelum menutup halaman.
        </p>
        <CreateMembersForm />
      </section>
      <section>
        <Suspense fallback={<Spinner />}>
          <MemberList />
        </Suspense>
      </section>
    </div>
  );
}

async function MemberList() {
  await requireAdmin();
  // ponytail: no pagination; fine for a few thousand IDs
  const rows = await db.select().from(members).orderBy(desc(members.createdAt));

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Belum ada User ID. Buat yang pertama di panel kiri.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">User ID</th>
            <th className="px-4 py-3 font-medium">Keterangan</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Dibuat</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((m) => (
            <tr key={m.id} className="hover:bg-slate-50/60">
              <td className="px-4 py-3 font-mono font-semibold text-slate-800">{m.username}</td>
              <td className="max-w-48 truncate px-4 py-3 text-slate-600">{m.label ?? "—"}</td>
              <td className="px-4 py-3">
                {m.usedAt ? (
                  <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600" title={formatDate(m.usedAt)}>
                    Sudah dipakai
                  </span>
                ) : (
                  <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    Aktif
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(m.createdAt)}</td>
              <td className="px-4 py-3 text-right">
                {!m.usedAt && (
                  <form action={deleteMember}>
                    <input type="hidden" name="id" value={m.id} />
                    <button className="text-xs font-medium text-red-600 hover:underline" aria-label={`Hapus ${m.username}`}>
                      Hapus
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
