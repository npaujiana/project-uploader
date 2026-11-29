// Self-check for the security-critical helpers: `npm run check`
import assert from "node:assert/strict";
import { hashPassword, ID_CHARS, randomCode, safeEqual, sniffImage, verifyPassword } from "../src/lib/security.ts";

const hash = await hashPassword("rahasia123");
assert.equal(await verifyPassword("rahasia123", hash), true);
assert.equal(await verifyPassword("rahasia124", hash), false);
assert.equal(await verifyPassword("x", "garbage"), false);
assert.notEqual(hash, await hashPassword("rahasia123"), "salt must differ");

assert.equal(safeEqual("admin", "admin"), true);
assert.equal(safeEqual("admin", "admin2"), false);

const id = randomCode(8, ID_CHARS);
assert.match(id, /^[A-HJKMNP-Z2-9]{8}$/);

const bytes = (...b) => new Uint8Array([...b, ...new Array(12).fill(0)]);
assert.equal(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0)), "jpg");
assert.equal(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47)), "png");
assert.equal(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "webp");
assert.equal(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>")), null);
assert.equal(sniffImage(new TextEncoder().encode("GIF89a.........")), null);

console.log("✓ security helpers OK");
