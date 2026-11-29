import Link from "next/link";
import { AuthShell, btnGhostCls } from "@/components/ui";

export default function DonePage() {
  return (
    <AuthShell>
      <div className="text-center">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="size-7" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Data berhasil dikirim</h1>
        <p className="mt-2 text-sm text-slate-500">
          Terima kasih. Anda sudah otomatis keluar dan User ID tersebut kini tidak berlaku lagi.
        </p>
        <Link href="/" className={`${btnGhostCls} mt-6`}>
          Kembali ke halaman masuk
        </Link>
      </div>
    </AuthShell>
  );
}
