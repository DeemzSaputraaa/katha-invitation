# Arsitektur Backend Katha (Nuxt 4 + Nitro + PostgreSQL + Drizzle ORM)

## Struktur Direktori

```text
server/
├── api/
│   ├── health.get.ts          # Health check server & koneksi DB
│   └── v1/
│       ├── auth/              # login, logout, session, verifikasi email, reset password
│       ├── public/            # Endpoint publik (katalog, undangan by slug, RSVP)
│       ├── media/             # Penyajian file media
│       ├── internal/          # Job terjadwal (Bearer NUXT_CRON_SECRET)
│       └── admin/             # Endpoint staff (role: admin, super_admin)
├── routes/
│   └── sitemap.xml.ts         # Sitemap, diprerender saat build
├── database/
│   ├── migrations/            # Output migrasi SQL dari drizzle-kit
│   └── schema/
│       ├── enums.ts           # user_role, invitation_status, order_status
│       ├── users.ts           # Tabel users (admin & super_admin)
│       ├── sessions.ts        # Session opaque + hash token & CSRF
│       ├── auth-rate-limits.ts# Counter rate limit atomik
│       ├── templates.ts       # Tabel templates (katalog desain undangan)
│       ├── invitations.ts     # Tabel invitations (konten JSONB + slug unik)
│       ├── orders.ts          # Tabel orders (harga snapshot; kontak pemesan di metadata)
│       ├── relations.ts       # Relasi Drizzle antar tabel
│       └── index.ts           # Barrel export skema
├── middleware/
│   ├── 01.security-headers.ts # Header keamanan dasar untuk /api/*
│   └── 10.auth.ts             # Session opsional + CSRF untuk mutasi
├── services/
│   ├── admin/                 # Undangan, pesanan, template, media, staff, audit
│   ├── rsvp/                  # RSVP & ucapan tamu
│   └── auth/
│       ├── auth-service.ts    # Login, dummy verification, DTO
│       ├── session-service.ts # Buat/validasi/revoke session, idle & absolute TTL
│       └── rate-limit-service.ts # PostgreSQL atomic fixed-window limiter
└── utils/
    ├── auth/
    │   ├── config.ts          # Konfigurasi TTL, cookie, origin, proxy
    │   ├── cookies.ts         # Cookie HttpOnly/CSRF + prefix __Host-
    │   ├── csrf.ts            # Origin/Referer + token CSRF per session
    │   ├── dto.ts             # DTO user aman (tanpa passwordHash/token)
    │   ├── password.ts        # Argon2id + dummy hash
    │   ├── request.ts         # IP/client & user agent
    │   ├── session-context.ts # Resolusi session per request + attach actor
    │   ├── tokens.ts          # Token acak, SHA-256, perbandingan konstan
    │   └── validation.ts      # Zod strict body schemas
    ├── api-response.ts        # Format respons & error standar
    ├── auth-context.ts        # Actor, guard role/verified, kepemilikan resource
    └── db.ts                  # Singleton koneksi PostgreSQL + Drizzle ORM
```

## Autentikasi

- Session opaque di database; cookie hanya membawa token, yang disimpan sebagai
  hash SHA-256. Masa berlaku default 30 hari, atau 7 hari tanpa aktivitas.
- Password di-hash dengan Argon2id. Akun staff dibuat oleh super admin atau
  `npm run staff:create`; tidak ada pendaftaran publik.
- Setiap mutasi wajib membawa Origin/Referer yang sah. Bila ada session, header
  `X-CSRF-Token` juga wajib cocok.
- Setiap endpoint admin wajib memanggil `requireStaffAccess` atau
  `requireSuperAdmin`, dan query data milik admin wajib difilter kepemilikannya.
