import { count, desc, eq, like, or } from "drizzle-orm";
import { Suspense } from "react";
import { inputCls, Spinner } from "@/components/ui";
import { formatDate } from "@/lib/config";
import { db } from "@/lib/db";
import { members, submissions } from "@/lib/schema";
import { requireAdmin } from "@/lib/session";

const LIMIT = 200;

export default function SubmissionsPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Spinner />}>
      <Submissions searchParams={searchParams} />
    </Suspense>
  );
}

async function Submissions({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const pattern = `%${q}%`;

  const [stats, rows] = await Promise.all([
    db.select({ total: count(), used: count(members.usedAt) }).from(members).get(),
    db
      .select({ s: submissions, username: members.username, label: members.label })
      .from(submissions)
      .innerJoin(members, eq(submissions.memberId, members.id))
      .where(
        q
          ? or(like(submissions.fullName, pattern), like(submissions.phone, pattern), like(members.username, pattern))
          : undefined,
      )
      .orderBy(desc(submissions.createdAt))
      // ponytail: newest 200 only; add cursor pagination when volume grows past that
      .limit(LIMIT),
  ]);

  const total = stats?.total ?? 0;
  const used = stats?.used ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Data masuk" value={used} />
        <Stat label="User ID belum dipakai" value={total - used} />
        <Stat label="Total User ID diterbitkan" value={total} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Data Masuk</h1>
        <form className="flex gap-2 sm:w-80">
          <input name="q" defaultValue={q} placeholder="Cari nama, no. HP, atau User ID" className={`${inputCls} py-2 text-sm`} />
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">
          {q ? `Tidak ada data untuk "${q}".` : "Belum ada data yang masuk."}
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ s, username, label }) => (
            <li key={s.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <Gallery images={s.images} name={s.fullName} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-slate-900">{s.fullName}</h2>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">{username}</span>
                </div>
                <a
                  href={`https://wa.me/${waNumber(s.phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit text-sm text-emerald-700 hover:underline"
                >
                  {s.phone}
                </a>
                {s.note && <p className="whitespace-pre-line text-sm text-slate-600">{s.note}</p>}
                <div className="mt-auto flex justify-between gap-2 pt-2 text-xs text-slate-400">
                  <span>{formatDate(s.createdAt)}</span>
                  {label && <span className="truncate">{label}</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {rows.length === LIMIT && <p className="text-center text-xs text-slate-400">Menampilkan {LIMIT} data terbaru.</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value.toLocaleString("id-ID")}</p>
    </div>
  );
}

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [first, ...rest] = images;
  const src = (key: string) => `/api/files/${key}`;
  return (
    <div className="bg-slate-100">
      <a href={src(first)} target="_blank" rel="noopener noreferrer">
        <img src={src(first)} alt={`Gambar dari ${name}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
      </a>
      {rest.length > 0 && (
        <div className="grid grid-cols-4 gap-1 p-1">
          {rest.map((key, i) => (
            <a key={key} href={src(key)} target="_blank" rel="noopener noreferrer">
              <img src={src(key)} alt={`Gambar ${i + 2} dari ${name}`} loading="lazy" className="aspect-square w-full rounded object-cover" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** 0812… → 62812… for wa.me links. */
function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}
