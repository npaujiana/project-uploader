// Shared by client and server.
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Portal Unggah";
export const MAX_FILES = 5;
export const MAX_FILE_MB = 4;

export function formatDate(d: Date | null): string {
  if (!d) return "—";
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
}
