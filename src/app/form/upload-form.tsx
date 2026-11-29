"use client";

import { useActionState, useEffect, useState, startTransition, type FormEvent } from "react";
import { btnCls, ErrorText, Field, inputCls } from "@/components/ui";
import { MAX_FILE_MB, MAX_FILES } from "@/lib/config";
import { logout, submitForm } from "../actions";

const MAX_DIM = 1920;

/** Resize to ≤1920px JPEG in the browser: faster uploads on mobile, strips EXIF/GPS, fits serverless body limits. */
async function compress(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNG → white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // server still validates the original
  }
}

export function UploadForm({ username }: { username: string }) {
  const [state, formAction, pending] = useActionState(submitForm, undefined);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [localError, setLocalError] = useState("");
  const [compressing, setCompressing] = useState(false);

  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  async function onPick(list: FileList | null) {
    setLocalError("");
    const picked = Array.from(list ?? []);
    if (picked.length > MAX_FILES) {
      setLocalError(`Maksimal ${MAX_FILES} gambar.`);
      return;
    }
    setCompressing(true);
    const out = await Promise.all(picked.map(compress));
    setCompressing(false);
    const tooBig = out.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) {
      setLocalError(`"${tooBig.name}" lebih dari ${MAX_FILE_MB} MB.`);
      return;
    }
    setFiles(out);
    setPreviews(out.map((f) => URL.createObjectURL(f)));
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (files.length === 0) {
      setLocalError("Unggah minimal 1 gambar.");
      return;
    }
    const fd = new FormData(e.currentTarget);
    fd.delete("images");
    files.forEach((f) => fd.append("images", f));
    startTransition(() => formAction(fd));
  }

  const busy = pending || compressing;

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Formulir Data</h1>
          <p className="mt-1 text-sm text-slate-500">
            Masuk sebagai <span className="font-mono font-semibold text-slate-700">{username}</span>
          </p>
        </div>
        <form action={logout}>
          <button className="text-sm font-medium text-slate-500 hover:text-slate-800">Keluar</button>
        </form>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nama lengkap">
          <input name="fullName" required maxLength={100} autoComplete="name" className={inputCls} />
        </Field>
        <Field label="No. HP / WhatsApp">
          <input
            name="phone"
            required
            type="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="08xxxxxxxxxx"
            autoComplete="tel"
            className={inputCls}
          />
        </Field>
        <Field label="Keterangan (opsional)">
          <textarea name="note" rows={3} maxLength={2000} className={`${inputCls} resize-y`} />
        </Field>

        <Field label="Gambar" hint={`JPG, PNG, atau WEBP · maksimal ${MAX_FILES} gambar`}>
          <span className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/50 has-[:focus-visible]:border-indigo-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-8 text-indigo-500" aria-hidden>
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-4.5-4.5L6 21" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-sm font-medium text-slate-700">
              {compressing ? "Memproses gambar…" : files.length ? `${files.length} gambar dipilih — ketuk untuk ganti` : "Ketuk untuk pilih gambar"}
            </span>
            <input
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => onPick(e.target.files)}
            />
          </span>
        </Field>

        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {previews.map((src, i) => (
              <img key={src} src={src} alt={`Pratinjau ${i + 1}`} className="aspect-square w-full rounded-lg border border-slate-200 object-cover" />
            ))}
          </div>
        )}

        <ErrorText>{localError || state?.error}</ErrorText>

        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          Setelah dikirim, Anda otomatis keluar dan User ID ini tidak dapat digunakan lagi. Pastikan data sudah benar.
        </p>

        <button disabled={busy} className={`${btnCls} w-full`}>
          {pending ? "Mengirim…" : "Kirim Data"}
        </button>
      </form>
    </>
  );
}
