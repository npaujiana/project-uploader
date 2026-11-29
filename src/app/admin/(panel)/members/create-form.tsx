"use client";

import { useActionState, useState } from "react";
import { btnCls, btnGhostCls, ErrorText, Field, inputCls } from "@/components/ui";
import { createMembers } from "../../../actions";

export function CreateMembersForm() {
  const [state, formAction, pending] = useActionState(createMembers, undefined);
  const [copied, setCopied] = useState(false);
  const created = state?.created ?? [];
  const asText = created.map((c) => `User ID: ${c.username}\nPassword: ${c.password}`).join("\n\n");

  async function copy() {
    await navigator.clipboard.writeText(asText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-4">
        <Field label="Jumlah">
          <input name="count" type="number" min={1} max={100} defaultValue={1} required className={inputCls} />
        </Field>
        <Field label="Keterangan (opsional)" hint="Mis. nama penerima atau batch — hanya terlihat oleh admin.">
          <input name="label" maxLength={100} className={inputCls} />
        </Field>
        <ErrorText>{state?.error}</ErrorText>
        <button disabled={pending} className={`${btnCls} w-full`}>
          {pending ? "Membuat…" : "Buat User ID"}
        </button>
      </form>

      {created.length > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-emerald-800">{created.length} User ID dibuat</p>
            <button type="button" onClick={copy} className={`${btnGhostCls} py-1 text-xs`}>
              {copied ? "Tersalin ✓" : "Salin semua"}
            </button>
          </div>
          <ul className="max-h-72 space-y-1.5 overflow-y-auto font-mono text-sm">
            {created.map((c) => (
              <li key={c.username} className="flex justify-between gap-3 rounded-lg bg-white px-3 py-1.5">
                <span className="font-semibold text-slate-800">{c.username}</span>
                <span className="text-slate-600">{c.password}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
