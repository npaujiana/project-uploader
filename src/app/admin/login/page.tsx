import { LoginForm } from "@/components/login-form";
import { AuthShell } from "@/components/ui";
import { adminLogin } from "../../actions";

export default function AdminLoginPage() {
  return (
    <AuthShell>
      <span className="mb-3 inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white">
        Admin
      </span>
      <h1 className="text-xl font-semibold text-slate-900">Masuk Panel Admin</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">Kelola User ID dan lihat data yang masuk.</p>
      <LoginForm action={adminLogin} idLabel="Username" />
    </AuthShell>
  );
}
