# Arsitektur Backend Katha (Nuxt 4 + Nitro + PostgreSQL + Drizzle ORM)

## Struktur Direktori

```text
server/
├── api/
│   ├── health.get.ts          # Health check server & koneksi DB
│   └── v1/
│       ├── auth/              # register, login, logout, logout-all, session
│       ├── public/            # Endpoint publik (katalog template, undangan by slug)
│       ├── customer/          # Endpoint pelanggan (role: customer, scoped by userId)
│       └── admin/             # Endpoint admin (role: admin, full management)
├── database/
│   ├── migrations/            # Output migrasi SQL dari drizzle-kit
│   └── schema/
│       ├── enums.ts           # user_role, invitation_status, order_status
│       ├── users.ts           # Tabel users (admin & customer, email_verified_at)
│       ├── sessions.ts        # Session opaque + hash token & CSRF
│       ├── auth-rate-limits.ts# Counter rate limit atomik
│       ├── templates.ts       # Tabel templates (katalog desain undangan)
│       ├── invitations.ts     # Tabel invitations (konten JSONB + slug unik)
│       ├── orders.ts          # Tabel orders (transaksi & snapshot harga)
│       ├── relations.ts       # Relasi Drizzle antar tabel
│       └── index.ts           # Barrel export skema
├── middleware/
│   ├── 01.security-headers.ts # Header keamanan dasar untuk /api/*
│   └── 10.auth.ts             # Session opsional + CSRF untuk mutasi
├── services/
│   └── auth/
│       ├── auth-service.ts    # Register/login, dummy verification, DTO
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

Dokumentasi lengkap autentikasi: [`docs/authentication.md`](../docs/authentication.md).
