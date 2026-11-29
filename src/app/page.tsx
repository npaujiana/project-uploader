import { LoginForm } from "@/components/login-form";
import { AuthShell } from "@/components/ui";
import { memberLogin } from "./actions";

export default function MemberLoginPage() {
  return (
    <AuthShell>
      <h1 className="text-xl font-semibold text-slate-900">Masuk</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Gunakan User ID dan password yang diberikan admin. Setiap User ID hanya berlaku untuk satu kali pengiriman.
      </p>
      <LoginForm action={memberLogin} idLabel="User ID" />
    </AuthShell>
  );
}
