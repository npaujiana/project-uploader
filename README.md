# Portal Unggah

Aplikasi web untuk mengumpulkan data dan gambar dengan **User ID sekali pakai**.

- **Member**: login dengan User ID + password dari admin → isi form & unggah gambar → otomatis logout, User ID langsung hangus.
- **Admin**: login → lihat semua data & gambar yang masuk (dengan pencarian) → terbitkan User ID + password (satuan atau massal hingga 100 sekaligus).

## Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, Partial Prerendering), React 19, TypeScript |
| UI | Tailwind CSS 4, responsif & mobile-first |
| Database | SQLite/libSQL via Drizzle ORM. Lokal pakai file, produksi pakai [Turso](https://turso.tech) |
| Penyimpanan gambar | Bucket kompatibel S3 yang **privat** (Cloudflare R2 / AWS S3 / MinIO). Lokal pakai folder `.uploads` |
| Hosting | Vercel (atau VPS/Docker apa pun yang menjalankan Node) |

## Keamanan

- Password member di-hash dengan **scrypt** (pakai salt), dan hanya ditampilkan sekali saat dibuat.
- Sesi disimpan di cookie JWT yang ditandatangani (HS256) dengan flag `httpOnly`, `secure`, dan `SameSite=Lax`.
- **Sekali pakai dijamin di level database**: ada constraint `UNIQUE(member_id)` dan penulisannya atomik (batch transaksi), jadi tetap aman walau tombol kirim ditekan dua kali.
- Gambar divalidasi lewat *magic bytes* (bukan dari ekstensi/MIME), hanya JPG/PNG/WEBP, jadi SVG/HTML berbahaya ditolak.
- Gambar tidak pernah diberi URL publik. Gambar hanya bisa diakses admin yang sedang login, lewat `/api/files/*`.
- Gambar dikompres di browser (maks. 1920px, JPEG). Upload jadi lebih cepat di HP, metadata EXIF/GPS ikut terhapus, dan ukurannya muat di batas body request serverless.
- Server Actions punya proteksi CSRF bawaan (pengecekan Origin), plus header keamanan (HSTS, X-Frame-Options, nosniff).

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env      # isi ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET
npm run db:push           # buat tabel (lokal: local.db)
npm run dev               # http://localhost:3000
```

- Halaman member: `/`
- Panel admin: `/admin`

## Deploy ke produksi (Vercel + Turso + Cloudflare R2)

1. **Turso**: `turso db create portal`, lalu ambil URL dan token. Isi `DATABASE_URL` dan `DATABASE_AUTH_TOKEN`, kemudian jalankan `npm run db:push` sekali.
2. **Cloudflare R2**: buat bucket (biarkan privat) dan API token dengan akses Object Read & Write. Isi `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, dan `S3_SECRET_ACCESS_KEY`.
3. **Vercel**: import repo, masukkan semua env dari `.env.example`, lalu deploy.

> Di Vercel, `S3_*` **wajib** diisi karena disk serverless tidak permanen. Di VPS, folder `.uploads` bisa dipakai, asalkan ikut di-backup.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` / `build` / `start` | Development / build / produksi |
| `npm run db:push` | Sinkronkan skema ke database |
| `npm run typecheck` | Pemeriksaan TypeScript |
| `npm run check` | Self-test helper keamanan (hash, deteksi gambar) |

## Kustomisasi cepat

- Nama aplikasi: env `NEXT_PUBLIC_APP_NAME`
- Field form: `src/app/form/upload-form.tsx` (UI) dan `submitForm` di `src/app/actions.ts` (validasi)
- Batas gambar: `src/lib/config.ts`
