/**
 * Seed idempotent:
 * - 9 template katalog Katha (aurelia, florena, rosalia, amalia,
 *   azure-garden, azure-garden-aria, yusuf-anggi, noir-gold, ciela)
 * - akun staff pertama (super_admin) dari ADMIN_EMAIL / ADMIN_PASSWORD
 *
 * Memakai driver HTTP Neon (`@neondatabase/serverless`) — sama dengan runtime
 * aplikasi, jadi tidak ada koneksi TCP yang perlu ditutup.
 *
 * Jalankan setelah migrasi:
 *   npm run db:migrate
 *   npm run db:seed
 */
import { existsSync, readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'
import { argon2idAsync } from '@noble/hashes/argon2.js'

function loadEnvFile(file) {
  if (!existsSync(file)) {
    return
  }

  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()

    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      continue
    }

    const index = trimmed.indexOf('=')
    const key = trimmed.slice(0, index).trim()
    let value = trimmed.slice(index + 1).trim()

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\''))) {
      value = value.slice(1, -1)
    }

    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

loadEnvFile('.env')

const databaseUrl = (process.env.DATABASE_URL || process.env.NUXT_DATABASE_URL || '').trim()

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Seed dibatalkan.')
  process.exit(1)
}

const sql = neon(databaseUrl, { arrayMode: false, fullResults: false })

const templateSeeds = [
  {
    slug: 'aurelia',
    component: 'aurelia',
    name: 'Celestine',
    category: 'Elegant',
    description: 'Editorial mewah dengan serif italic anggun di atas soft blue. Untuk pernikahan gedung yang sophisticated.',
    previewImage: '/images/templates/preview/aurelia.webp',
    sortOrder: 10,
  },
  {
    slug: 'florena',
    component: 'florena',
    name: 'Evergreen',
    category: 'Floral',
    description: 'Romantis dan hangat dengan dedaunan botanical, hijau sage, krem, serta aksen terracotta. Untuk perayaan bernuansa taman.',
    previewImage: '/images/templates/preview/florena.webp',
    sortOrder: 20,
  },
  {
    slug: 'rosalia',
    component: 'rosalia',
    name: 'Rosé Royale',
    category: 'Elegant',
    description: 'Blush pink romantis dengan panel wine rose dan segel monogram, kartu tanggal menumpuk di bawah foto, dan galeri berbingkai kartu putih.',
    previewImage: '/images/templates/preview/rosalia.webp',
    sortOrder: 30,
  },
  {
    slug: 'amalia',
    component: 'amalia',
    name: 'Amalia',
    category: 'Floral',
    description: 'Kaligrafi romantis, pink lembut, dan bingkai floral klasik. Portofolio katalog Katha.',
    previewImage: '/images/templates/amalia.webp',
    sortOrder: 40,
  },
  {
    slug: 'azure-garden',
    component: 'azure-garden',
    name: 'Sapphire Bloom',
    category: 'Floral',
    description: 'Botanical biru premium dengan ilustrasi watercolor, bingkai tipis keemasan, dan komposisi editorial. Untuk pernikahan taman yang tenang dan berkelas.',
    previewImage: '/images/templates/preview/azure-garden.webp',
    sortOrder: 50,
  },
  {
    slug: 'azure-garden-aria',
    component: 'azure-garden-aria',
    name: 'Sapphire Serenade',
    category: 'Floral',
    description: 'Azure Garden dalam layout split Aurelia: panel nama yang tenang di kiri dan alur undangan botanical biru di kolom kanan. Untuk pernikahan taman yang intim dan berkelas.',
    previewImage: '/images/templates/preview/azure-garden-aria.webp',
    sortOrder: 60,
  },
  {
    slug: 'yusuf-anggi',
    component: 'yusuf-anggi',
    name: 'Emerald Vow',
    category: 'Floral',
    description: 'Layout split kiri-kanan seperti Azure Garden Aria: panel nama yang tenang di kiri dan alur undangan di kolom kanan. Contoh pasangan Yusuf & Anggi, dengan tema visual yang dapat disesuaikan.',
    previewImage: '/images/templates/preview/yusuf-anggi.webp',
    sortOrder: 65,
  },
  {
    slug: 'noir-gold',
    component: 'noir-gold',
    name: 'Onyx Imperial',
    category: 'Elegant',
    description: 'Editorial monokrom: foto pasangan full-bleed, tipografi Cinzel yang tegas, dan aksen gold di atas kanvas hitam-putih. Tanpa ornamen bunga, untuk pernikahan modern yang berkelas.',
    previewImage: '/images/templates/preview/noir-gold.webp',
    sortOrder: 70,
  },
  {
    slug: 'ciela',
    component: 'ciela',
    name: 'Lumière',
    category: 'Elegant',
    description: 'Kolom editorial terpusat tanpa ornamen bunga: tipografi Prata, lockup nama bertingkat, permukaan blush dan biru senja yang bersih, plus animasi masuk berlapis. Untuk pernikahan yang tenang dan personal.',
    previewImage: '/images/templates/preview/ciela.webp',
    sortOrder: 80,
  },
  {
    slug: 'vintage-jawa',
    component: 'vintage-jawa',
    name: 'Kraton Heritage',
    category: 'Floral',
    description: 'Nuansa Jawa klasik: marun, krem, dan emas dengan bingkai lengkung dan oval, bunga sudut yang naik dan bergoyang, serta siluet candi. Untuk pernikahan adat yang hangat.',
    previewImage: '/images/templates/preview/vintage-jawa.webp',
    sortOrder: 90,
  },
  {
    slug: 'sinema',
    component: 'sinema',
    name: 'Velvet Cinema',
    category: 'Modern',
    description: 'Latar video penuh layar dengan teks putih, nama pasangan besar, foto mempelai berlabel vertikal, dan alur sinematik.',
    previewImage: '/images/templates/preview/sinema.webp',
    sortOrder: 100,
  },
  {
    slug: 'harum-ganny',
    component: 'harum-ganny',
    name: 'Ivory Memoir',
    category: 'Floral',
    description: 'Sampul foto penuh, hero slideshow, kartu coklat-ivory, galeri, dan amplop digital.',
    previewImage: '/images/templates/preview/harum-ganny.webp',
    sortOrder: 110,
  },
  {
    slug: 'rio-lukma',
    component: 'rio-lukma',
    name: 'Midnight Butterfly',
    category: 'Elegant',
    description: 'Sampul penuh bunga, hero video dengan kupu-kupu, countdown, dan ucapan berlatar biru tua.',
    previewImage: '/images/templates/preview/rio-lukma.webp',
    sortOrder: 120,
  },
  {
    slug: 'amalia-fajar',
    component: 'amalia-fajar',
    name: 'Blossom Gate',
    category: 'Floral',
    description: 'Pintu floral pembuka, kaligrafi pink-biru, partikel emas, dan bingkai kertas bunga.',
    previewImage: '/images/templates/preview/amalia-fajar.webp',
    sortOrder: 130,
  },
  {
    slug: 'amber-vow',
    component: 'amber-vow',
    name: 'Amber Vow',
    category: 'Floral',
    description: 'Layout split seperti Emerald Vow dalam warna cokelat keemasan, dengan video hero bernuansa Jawa: air terjun, gunungan, wayang, dan joglo.',
    previewImage: '/images/templates/preview/amber-vow.webp',
    sortOrder: 66,
  },
]

async function main() {
  for (const template of templateSeeds) {
    await sql`
      insert into templates (
        slug, component, name, category, description, preview_image, sort_order
      ) values (
        ${template.slug}, ${template.component}, ${template.name}, ${template.category},
        ${template.description}, ${template.previewImage}, ${template.sortOrder}
      )
      on conflict (slug) do nothing
    `
  }

  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD || ''
  const adminName = (process.env.ADMIN_NAME || 'Admin Katha').trim()

  if (!adminEmail || !adminPassword) {
    console.log('Template awal siap. ADMIN_EMAIL/ADMIN_PASSWORD belum diatur; akun staff dilewati.')
  }
  else if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD minimal 8 karakter.')
  }
  else {
    const existing = await sql`
      select id from users
      where lower(email) = ${adminEmail} and deleted_at is null
      limit 1
    `

    if (existing.length > 0) {
      await sql`
        update users
        set role = 'super_admin', is_active = true,
            email_verified_at = coalesce(email_verified_at, now()),
            updated_at = now()
        where id = ${existing[0].id}
      `
      console.log(`Akun ${adminEmail} sudah ada; role super_admin & verifikasi dipastikan aktif (password tidak diubah).`)
    }
    else {
      // Argon2id murni JS: hash yang sama persis dengan runtime server
      // (tanpa modul native maupun Wasm, sehingga aman di Cloudflare Workers).
      // Format PHC-nya identik dengan hash-wasm/@node-rs/argon2.
      const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
      const digest = await argon2idAsync(adminPassword, salt, {
        t: 2,
        m: 19456,
        p: 1,
        version: 19,
        dkLen: 32,
      })
      const b64 = bytes => Buffer.from(bytes).toString('base64').replace(/=+$/, '')
      const passwordHash = `$argon2id$v=19$m=19456,t=2,p=1$${b64(salt)}$${b64(digest)}`

      await sql`
        insert into users (name, email, password_hash, role, is_active, email_verified_at)
        values (${adminName}, ${adminEmail}, ${passwordHash}, 'super_admin', true, now())
      `
      console.log(`Akun super_admin ${adminEmail} berhasil dibuat.`)
    }
  }

  console.log('Seed selesai.')
}

try {
  await main()
}
catch (error) {
  console.error('Seed gagal:', error instanceof Error ? error.message : error)
  process.exitCode = 1
}
