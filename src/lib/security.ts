// Pure helpers (node:crypto only) so scripts/check.mjs can import them directly.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const KEYLEN = 32;

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEYLEN, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scryptAsync(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash || hash.length !== KEYLEN * 2) return false;
  return timingSafeEqual(await scryptAsync(password, Buffer.from(salt, "hex")), Buffer.from(hash, "hex"));
}

/** Constant-time string compare (for the env-based admin credentials). */
export function safeEqual(a: string, b: string): boolean {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

// No 0/O/1/I/L so IDs can be read out loud or typed from a printout.
export const ID_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PASS_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

export function randomCode(length: number, alphabet: string): string {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export type ImageExt = "jpg" | "png" | "webp";

/** Detect the real image type from magic bytes; the client-sent MIME type is not trusted. */
export function sniffImage(b: Uint8Array): ImageExt | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}
