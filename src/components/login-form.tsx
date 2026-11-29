"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { btnCls, ErrorText, Field, inputCls } from "./ui";

export function LoginForm({
  action,
  idLabel,
}: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  idLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <Field label={idLabel}>
        <input name="username" required autoComplete="username" autoCapitalize="characters" className={inputCls} />
      </Field>
      <Field label="Password">
        <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </Field>
      <ErrorText>{state?.error}</ErrorText>
      <button disabled={pending} className={`${btnCls} w-full`}>
        {pending ? "Memproses…" : "Masuk"}
      </button>
    </form>
  );
}
