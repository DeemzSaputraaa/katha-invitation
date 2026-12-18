import { argon2idAsync } from '@noble/hashes/argon2.js'

/**
 * Hash password memakai Argon2id implementasi murni JavaScript
 * (`@noble/hashes/argon2`) agar dapat berjalan di Cloudflare Workers.
 *
 * ## Kenapa bukan `hash-wasm`
 *
 * Sebelumnya modul ini memakai `hash-wasm`, yang mengompilasi Wasm secara lazy
 * pada panggilan pertama. Cloudflare Workers (workerd) melarang generasi kode
 * Wasm dari byte di dalam request:
 *
 *   CompileError: WebAssembly.compile(): Wasm code generation disallowed by embedder
 *
 * Warm-up di module scope pun tidak menolong: `WebAssembly.compile()` di
 * workerd menggantung (tidak pernah resolve), sementara `WebAssembly.Module`
 * sinkron hanya bekerja untuk byte yang tersedia saat startup. Akibatnya
 * panggilan Argon2 pertama di dalam request selalu gagal dan login, registrasi,
 * serta reset password tidak pernah berhasil di Workers.
 *
 * `@noble/hashes` tidak memakai Wasm sama sekali, sehingga identik di Node
 * maupun workerd. Format keluarannya sama persis dengan `hash-wasm` dan
 * `@node-rs/argon2` (PHC `$argon2id$v=19$...`), jadi hash lama tetap dapat
 * diverifikasi tanpa migrasi data.
 *
 * Parameter mengikuti rekomendasi OWASP (minimum 19 MiB, 2 iterasi,
 * paralelisme 1). Parameter tersimpan di dalam encoded hash sehingga hash lama
 * dengan parameter berbeda tetap dapat diverifikasi.
 */
export const ARGON2ID_OPTIONS = {
  /** KiB — setara memoryCost 19_456 pada @node-rs/argon2. */
  memorySize: 19_456,
  iterations: 2,
  parallelism: 1,
  hashLength: 32,
  saltLength: 16,
} as const

/**
 * Hash dummy valid untuk menyamakan biaya verifikasi ketika email tidak ditemukan.
 * Nilai ini bukan kredensial dan tidak dapat dipakai untuk login.
 */
export const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=19456,t=2,p=1$A7yUzx0LCtyVBWsvdxWjeg$xDSpxkV67orXvpsqCRG01IpquRB2PmpcDoCkZLdwa/Q'

/** Versi Argon2 (0x13 = 19) yang dipakai seluruh hash yang ada. */
const ARGON2_VERSION = 19

/** Salt acak baru per hash; salt tidak pernah dipakai ulang. */
function createSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(ARGON2ID_OPTIONS.saltLength))
}

/** base64 tanpa padding, sesuai format PHC. */
function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary).replace(/=+$/, '')
}

/** Dekode base64 PHC (menerima tanpa padding). */
function decodeBase64(value: string): Uint8Array | null {
  try {
    const padded = value + '='.repeat((4 - (value.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  }
  catch {
    return null
  }
}

interface ParsedArgon2Hash {
  version: number
  memorySize: number
  iterations: number
  parallelism: number
  salt: Uint8Array
  digest: Uint8Array
}

/**
 * Parse encoded Argon2id (format PHC). Mengembalikan `null` bila bentuknya tidak
 * dikenal, sehingga hash rusak diperlakukan sebagai gagal verifikasi.
 */
function parseArgon2Hash(encoded: string): ParsedArgon2Hash | null {
  const match = /^\$argon2id\$v=(\d+)\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(encoded)

  if (!match) {
    return null
  }

  const salt = decodeBase64(match[5]!)
  const digest = decodeBase64(match[6]!)

  if (!salt || !digest || salt.length === 0 || digest.length === 0) {
    return null
  }

  return {
    version: Number(match[1]),
    memorySize: Number(match[2]),
    iterations: Number(match[3]),
    parallelism: Number(match[4]),
    salt,
    digest,
  }
}

/** Perbandingan waktu-konstan sederhana agar tidak membocorkan isi digest. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false
  }

  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!
  }

  return diff === 0
}

/** Membuat hash Argon2id. Password mentah tidak pernah dicatat atau dikembalikan. */
export async function hashPassword(password: string): Promise<string> {
  const salt = createSalt()
  const digest = await argon2idAsync(password, salt, {
    t: ARGON2ID_OPTIONS.iterations,
    m: ARGON2ID_OPTIONS.memorySize,
    p: ARGON2ID_OPTIONS.parallelism,
    version: ARGON2_VERSION,
    dkLen: ARGON2ID_OPTIONS.hashLength,
  })

  return `$argon2id$v=${ARGON2_VERSION}$m=${ARGON2ID_OPTIONS.memorySize},t=${ARGON2ID_OPTIONS.iterations},p=${ARGON2ID_OPTIONS.parallelism}$${encodeBase64(salt)}$${encodeBase64(digest)}`
}

/**
 * Verifikasi password terhadap encoded Argon2 hash. Hash lama buatan
 * `hash-wasm` maupun `@node-rs/argon2` tetap dapat diverifikasi karena
 * parameternya dibaca dari hash itu sendiri.
 *
 * Hash rusak/tidak dikenal dianggap gagal verifikasi. Error di sini sengaja
 * tidak dilempar ke pemanggil (agar alur login tidak berubah), tetapi tetap
 * dicatat: tanpa log, kegagalan infrastruktur menyamar sebagai "password
 * salah". Password mentah dan hash tidak pernah dicatat.
 */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  if (!passwordHash) {
    return false
  }

  const parsed = parseArgon2Hash(passwordHash)

  if (!parsed) {
    return false
  }

  try {
    const digest = await argon2idAsync(password, parsed.salt, {
      t: parsed.iterations,
      m: parsed.memorySize,
      p: parsed.parallelism,
      version: parsed.version,
      dkLen: parsed.digest.length,
    })

    return timingSafeEqual(digest, parsed.digest)
  }
  catch (error) {
    console.error('[auth] Verifikasi password gagal dijalankan:', (error as Error)?.message ?? error)
    return false
  }
}

/**
 * Verifikasi dummy untuk email yang tidak ditemukan / akun tanpa password.
 * Selalu mengembalikan false, tetapi tetap menghabiskan waktu komputasi Argon2
 * agar respons tidak membocorkan keberadaan akun melalui timing.
 */
export async function verifyDummyPassword(password: string): Promise<false> {
  await verifyPassword(DUMMY_PASSWORD_HASH, password)
  return false
}

/** Cek apakah hash masih memakai parameter Argon2id yang diharapkan. */
export function isArgon2idHash(passwordHash: string | null | undefined): boolean {
  return typeof passwordHash === 'string' && passwordHash.startsWith('$argon2id$')
}
