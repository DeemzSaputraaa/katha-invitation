import { hashToken, safeTokenEqual } from './auth/tokens'

/**
 * Memeriksa header `Authorization: Bearer <secret>` untuk job terjadwal.
 * Secret kosong atau terlalu pendek = endpoint nonaktif.
 */
export function isValidCronAuthorization(header: string | undefined, secret: string): boolean {
  if (secret.length < 32 || !header?.startsWith('Bearer ')) {
    return false
  }

  // Dibandingkan sebagai hash supaya panjang secret tidak ikut terbocorkan.
  return safeTokenEqual(hashToken(header.slice('Bearer '.length)), hashToken(secret))
}
