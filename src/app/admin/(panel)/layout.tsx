import { Suspense, type ReactNode } from "react";
import { Logo, Spinner } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import { logout } from "../../actions";
import { AdminNav } from "./nav";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Logo />
          <AdminNav />
          <form action={logout} className="ml-auto">
            <button className="text-sm font-medium text-slate-500 hover:text-slate-900">Keluar</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<Spinner />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}

// Gate every panel page in one place; pages/actions still call requireAdmin() themselves.
async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
