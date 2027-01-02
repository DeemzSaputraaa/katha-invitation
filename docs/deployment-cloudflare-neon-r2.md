# Deploy Katha: Cloudflare Pages, Neon, R2, dan Resend

Dokumen ini adalah panduan deployment aplikasi Katha ke Cloudflare Pages.
Arsitektur produksi memakai:

- **Cloudflare Pages** untuk aset Nuxt dan worker Nitro;
- **Neon PostgreSQL** melalui HTTP driver (`@neondatabase/serverless`);
- **Cloudflare R2** untuk foto, audio, dan video undangan;
- **Resend** untuk verifikasi email dan reset password.

> Jangan isi kredensial di repository. Salin `.env.example` untuk lokal dan
> masukkan nilai sensitif melalui **Cloudflare Pages â†’ Settings â†’ Environment
> variables** di production/staging.

## 1. Prasyarat

- Node.js 22 atau lebih baru;
- akun Cloudflare dengan Pages dan R2 aktif;
- project Neon PostgreSQL;
- domain pengirim terverifikasi di Resend (`katha.web.id`);
- akses ke repository GitHub `DeemzSaputraaa/katha-invitation`.

## 2. Siapkan Neon

1. Buat project/branch Neon production, misalnya database `katha`.
2. Buat branch/database **terpisah** untuk staging dan integration test,
   misalnya `katha_staging` dan `katha_test`.
3. Ambil connection string pooled (host mengandung `-pooler`) untuk runtime.
4. Jalankan migrasi memakai connection string direct/pooler yang sesuai dari
   mesin tepercaya:

   ```bash
   DATABASE_URL="postgresql://â€¦/katha?sslmode=require" npm run db:migrate
   ADMIN_EMAIL="admin@katha.web.id" \
   ADMIN_PASSWORD="ganti-dengan-password-kuat" \
   npm run db:seed
   ```

`db:seed` idempoten: 9 template Katha (`aurelia`, `florena`, `rosalia`,
`amalia`, `azure-garden`, `azure-garden-aria`, `yusuf-anggi`, `noir-gold`,
`ciela`) dibuat
bila belum ada dan akun `super_admin` dari `ADMIN_EMAIL`/`ADMIN_PASSWORD`
dibuat bila belum ada (password akun yang sudah ada tidak diganti).

Untuk menambah akun `admin` biasa (atau akun staff lain), jalankan
`npm run staff:create`:

```bash
npm run staff:create -- --role admin \
  --email staff@katha.web.id \
  --password "ganti-dengan-password-kuat" \
  --name "Admin Katha"
```

Role yang tersedia hanya `admin` dan `super_admin`. Gunakan
`--update-password` bila ingin mengganti password akun yang sudah ada.

> Integration test hanya menerima nama database yang diakhiri `_test`. Salin
> `.env.test.example` menjadi `.env.test`, isi URL database test, lalu jalankan
> `npm run test:integration`.

## 3. Siapkan bucket R2

1. Di **Cloudflare Dashboard â†’ R2**, buat bucket `katha-invitations-media`.
   Nama ini harus sama dengan `bucket_name` pada `wrangler.jsonc`.
2. Buat API token R2 dengan izin **Object Read & Write** terbatas ke bucket
   tersebut.
3. Opsional tetapi direkomendasikan: hubungkan custom domain media, misalnya
   `media.katha.web.id`, kemudian isi `NUXT_MEDIA_R2_PUBLIC_BASE_URL` dengan
   URL tersebut.
4. Binding Pages bernama `MEDIA_BUCKET` sudah dideklarasikan di
   `wrangler.jsonc`. Tambahkan binding yang sama di dashboard Pages apabila
   deployment dilakukan dari Git integration.

Tanpa public base URL, media tetap dapat dibaca melalui endpoint aplikasi
`/api/v1/media/<storage-key>`.

## 4. Siapkan Resend

1. Verifikasi domain `katha.web.id` di Resend (SPF/DKIM).
2. Buat API key hanya dengan kemampuan mengirim email.
3. Gunakan alamat pengirim, misalnya `no-reply@katha.web.id`.

Tanpa API key, provider email sengaja berstatus `disabled`. Development lokal
tetap berjalan, tetapi verifikasi email dan reset password tidak mengirim email.

## 5. Buat Cloudflare Pages project

1. Buat project Pages dari repository GitHub.
2. Pilih branch production (`main`).
3. Atur build configuration:

   | Pengaturan | Nilai |
   | --- | --- |
   | Build command | `npm run build` |
| Build output directory | `dist` |
   | Node.js version | `22` |

4. Tambahkan binding R2 `MEDIA_BUCKET` ke bucket production.
5. Tambahkan environment variables berikut untuk **Production**:

   | Variable | Nilai |
   | --- | --- |
   | `NUXT_DATABASE_URL` | Neon pooled connection string production |
   | `NUXT_DATABASE_SSL` | `auto` |
   | `NUXT_MEDIA_DRIVER` | `r2` |
   | `NUXT_MEDIA_R2_ACCOUNT_ID` | Cloudflare account ID |
   | `NUXT_MEDIA_R2_BUCKET_NAME` | `katha-invitations-media` |
   | `NUXT_MEDIA_R2_ACCESS_KEY_ID` | R2 access key ID |
   | `NUXT_MEDIA_R2_SECRET_ACCESS_KEY` | R2 secret access key |
   | `NUXT_MEDIA_R2_PUBLIC_BASE_URL` | opsional, URL domain media |
   | `NUXT_EMAIL_API_KEY` | Resend API key |
   | `NUXT_EMAIL_FROM_EMAIL` | `no-reply@katha.web.id` |
   | `NUXT_EMAIL_FROM_NAME` | `Katha` |
   | `NUXT_EMAIL_APP_BASE_URL` | `https://katha.web.id` |
   | `NUXT_EMAIL_ADMIN_NOTIFY_EMAIL` | opsional, tujuan notifikasi staff |
   | `NUXT_CRON_SECRET` | opsional, acak minimal 32 karakter, untuk pembersihan media |
   | `NUXT_AUTH_TRUSTED_ORIGINS` | opsional, origin tambahan dipisah koma |

6. Untuk Preview/Staging, gunakan **database Neon, bucket R2, dan project
   Resend/domain pengirim yang terpisah**. Jangan pernah menggunakan resource
   production untuk preview deployment.

## 6. Hubungkan domain

1. Tambahkan `katha.web.id` di **Pages â†’ Custom domains**.
2. Ikuti instruksi DNS Cloudflare hingga status domain aktif.
3. Pastikan `NUXT_EMAIL_APP_BASE_URL=https://katha.web.id`.
4. Setelah domain aktif, uji canonical URL, Open Graph, login, upload media,
   dan email verifikasi/reset.

## 7. Pemeriksaan sebelum rilis

Jalankan dari root proyek:

```bash
npm run typecheck
npx eslint .
npm run test:unit
npm run build
```

Jika Neon database test tersedia:

```bash
npm run test:integration
```

Catatan: typecheck dapat menampilkan peringatan `vue-router/volar` dari
resolusi plugin Volar; selama perintah berakhir dengan exit code `0`, typecheck
berhasil.

## 8. Operasional dan keamanan

- Jangan commit `.env`, `.env.test`, `.dev.vars`, atau credential R2/Resend.
- Putar API key Resend dan R2 segera bila pernah terekspos.
- Buat akun pertama melalui `npm run db:seed`; role yang tersedia hanya
  `admin` dan `super_admin`.
- Pembersihan upload media yang gagal dijalankan setiap hari pukul 03.00 WIB oleh
  GitHub Actions (`.github/workflows/cleanup-media.yml`). Untuk mengaktifkannya,
  buat nilai acak (`openssl rand -hex 32`), lalu isi nilai yang sama sebagai
  `NUXT_CRON_SECRET` di Cloudflare Pages dan secret `CRON_SECRET` di repository
  GitHub. Tanpa keduanya, pembersihan dilewati.
- Monitor Cloudflare Workers/Pages logs dan Neon dashboard untuk error rate,
  latensi query, serta pemakaian storage R2.
