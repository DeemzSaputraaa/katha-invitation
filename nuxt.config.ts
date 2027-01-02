// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

// Nitro membuat virtual import dari string path; gunakan forward slash agar aman di Windows.
const apiErrorHandler = fileURLToPath(new URL('./server/error.ts', import.meta.url)).replace(/\\/g, '/')

// Domain publik untuk canonical & Open Graph. Samakan dengan `url` di
// app/data/site.ts saat pindah domain.
const publicSiteUrl = 'https://katha.web.id'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  future: {
    compatibilityVersion: 4,
  },

  devtools: { enabled: false },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      title: 'Katha — Undangan Digital Elegan',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Katha adalah layanan undangan digital elegan, personal, dan mudah dibagikan. Pilih template, kirim data, dan undangan siap disebar — untuk pernikahan, lamaran, dan momen spesial lainnya.',
        },
        { name: 'theme-color', content: '#ffffff' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Katha' },
        { property: 'og:title', content: 'Katha — Undangan Digital Elegan' },
        {
          property: 'og:description',
          content:
            'Rayakan momen spesial dengan undangan digital yang elegan, personal, dan mudah dibagikan.',
        },
        { property: 'og:image', content: `${publicSiteUrl}/og-cover.png` },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Katha — Undangan Digital Elegan' },
        {
          name: 'twitter:description',
          content:
            'Rayakan momen spesial dengan undangan digital yang elegan, personal, dan mudah dibagikan.',
        },
        { name: 'twitter:image', content: `${publicSiteUrl}/og-cover.png` },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        // Canonical sengaja TIDAK dipasang global: tiap halaman mengaturnya
        // sendiri (beranda, katalog, `/<slug>`). Bila dipasang di sini, Unhead
        // akan menambahkannya kembali saat hidrasi di halaman pratinjau draft
        // dan 404 yang seharusnya tanpa canonical.
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        // Stylesheet Google Fonts TIDAK dipasang global: tiap halaman memuat
        // hanya pasangan font yang benar-benar dipakai (lihat
        // `app/utils/invitation-fonts.ts`).
      ],
    },
  },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  modules: ['@nuxt/eslint'],

  typescript: {
    strict: true,
  },

  runtimeConfig: {
    public: {},
    // Server-only configuration (tidak pernah terekspos ke client bundle).
    // Nilai default kosong/aman agar kredensial build-time tidak ikut ter-bake ke
    // .output/server; runtime membaca NUXT_DATABASE_URL atau fallback
    // process.env.DATABASE_URL di server/utils/db.ts.
    databaseUrl: '',
    databaseSsl: 'auto',
    // Secret job terjadwal (NUXT_CRON_SECRET, minimal 32 karakter). Kosong = nonaktif.
    cronSecret: '',
    auth: {
      // Session opaque berbasis database.
      sessionAbsoluteTtlDays: 30,
      sessionIdleTtlDays: 7,
      // Origin tambahan (dipisah koma) untuk deployment yang berada di belakang
      // reverse proxy/domain terpisah. Origin request sendiri selalu diterima.
      trustedOrigins: '',
      // Hanya aktifkan jika server memang berada di belakang reverse proxy tepercaya.
      trustProxy: false,
      // Selalu true di production. Nilai ini hanya dapat memaksa secure cookie di non-production.
      cookieSecure: false,
    },
    // Penyimpanan file media.
    // `driver: 'auto'` memakai R2 bila binding MEDIA_BUCKET + kredensial S3
    // tersedia, dan filesystem (`.data/uploads`) untuk development lokal.
    media: {
      driver: 'auto',
      uploadDir: '',
      r2: {
        accountId: '',
        bucketName: '',
        accessKeyId: '',
        secretAccessKey: '',
        publicBaseUrl: '',
        presignExpiresSeconds: 300,
        uploadTtlSeconds: 1800,
      },
    },
    // Email transaksional (Resend).
    // Tanpa `apiKey`, provider otomatis `disabled`: email dilewati (bukan
    // error) sehingga development lokal tetap berjalan tanpa kredensial.
    email: {
      provider: '',
      apiKey: '',
      fromEmail: '',
      fromName: 'Katha',
      replyTo: '',
      // Base URL untuk membangun tautan verifikasi/reset di dalam email.
      appBaseUrl: '',
      // Tujuan notifikasi admin. Kosong = notifikasi admin dilewati.
      adminNotifyEmail: '',
      timeoutMs: 10000,
    },
  },

  routeRules: {
    // Dashboard admin adalah aplikasi terautentikasi; render di client agar
    // guard session/role tidak membocorkan shell admin pada SSR.
    '/admin/**': { ssr: false },
  },

  nitro: {
    // Preset Cloudflare Pages: hasil build ada di `dist` (aset + `_worker.js`).
    // Lihat `wrangler.jsonc` untuk binding R2.
    //
    // Preset ini SENGAJA hanya dipakai saat build produksi. Di `nuxt dev` Nitro
    // memakai runtime Node biasa karena emulasi `cloudflare-dev` menjalankan
    // aplikasi di dalam `workerd`: startup bertambah ~10 detik dan di Windows
    // proses `workerd` kerap mati di tengah jalan. Bila itu terjadi, proxy dev
    // Nitro tidak punya tujuan dan mengembalikan 503 "Dev server is
    // unavailable". Di lokal media memakai driver filesystem, jadi binding R2
    // memang tidak dibutuhkan saat development.
    preset: process.env.NODE_ENV === 'development' ? undefined : 'cloudflare-pages',
    // Diperlukan agar `useEvent()` (dan memoasi client database per request)
    // tersedia di Cloudflare Workers, bukan hanya Node.
    experimental: {
      asyncContext: true,
    },
    errorHandler: [apiErrorHandler],
    prerender: {
      // Halaman undangan statis + katalog. Undangan yang dikelola admin
      // dirender dinamis lewat API publik.
      routes: [
        '/',
        '/katalog',
        '/sitemap.xml',
        '/aurelia',
        '/florena',
        '/amalia',
        '/rosalia',
        '/azure-garden',
        '/azure-garden-aria',
        '/yusuf-anggi',
        '/noir-gold',
        '/ciela',
        '/vintage-jawa',
        '/sinema',
        '/amber-vow',
        '/harum-ganny',
        '/rio-lukma',
        '/amalia-fajar',
        '/celestine',
        '/evergreen',
        '/rose-royale',
        '/sapphire-bloom',
        '/sapphire-serenade',
        '/onyx-imperial',
        '/lumiere',
        '/kraton-heritage',
        '/velvet-cinema',
        '/emerald-vow',
        '/ivory-memoir',
        '/midnight-butterfly',
        '/blossom-gate',
        '/budi-sinta',
        '/templates',
        '/templates/aurelia',
        '/templates/florena',
        '/templates/amalia',
        '/templates/rosalia',
        '/templates/azure-garden',
        '/templates/azure-garden-aria',
        '/templates/yusuf-anggi',
        '/templates/noir-gold',
        '/templates/ciela',
        '/templates/vintage-jawa',
        '/templates/sinema',
        '/templates/amber-vow',
        '/templates/harum-ganny',
        '/templates/rio-lukma',
        '/templates/amalia-fajar',
      ],
    },
  },
})
