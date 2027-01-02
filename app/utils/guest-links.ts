/** Pembuat tautan undangan per tamu (Admin → Editor Undangan → Bagikan). */

export interface GuestEntry {
  name: string
  /** Nomor format internasional tanpa `+`; kosong = pilih kontak di WhatsApp. */
  phone: string
}

/** Sama dengan batas nama yang ditampilkan di cover undangan. */
export const GUEST_NAME_MAX = 120

export const DEFAULT_GUEST_MESSAGE = `Kepada Yth.
Bapak/Ibu/Saudara/i *{nama}*

Tanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara pernikahan kami:

*{pasangan}*

Info lengkap acara dapat dibuka di:
{link}

Merupakan suatu kehormatan bagi kami apabila Anda berkenan hadir dan memberikan doa restu. Terima kasih.`

/** `0812-3456-789` / `+62 812…` / `812…` → `62812…`. Kosong bila bukan nomor. */
export function normalizePhone(raw: string): string {
  const value = raw.trim()

  if (!/^\+?[\d\s().-]+$/.test(value)) return ''

  let digits = value.replace(/\D/g, '')

  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  else if (digits.startsWith('8') && !value.startsWith('+')) digits = `62${digits}`

  return digits.length >= 9 && digits.length <= 15 ? digits : ''
}

/**
 * Satu baris = satu tamu: `Nama` atau `Nama, nomor` (koma, titik koma, atau tab
 * hasil tempel dari Excel). Hanya bagian terakhir yang berupa nomor yang
 * dilepas, sehingga gelar seperti `Andi, S.Pd` tetap utuh.
 */
export function parseGuestLines(text: string): GuestEntry[] {
  const seen = new Set<string>()
  const guests: GuestEntry[] = []

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^(.*)[,;\t]([^,;\t]*)$/)
    const phone = match ? normalizePhone(match[2] ?? '') : ''
    const name = (phone ? match?.[1] ?? '' : line)
      .replace(/\s+/g, ' ')
      .replace(/^[\s,;]+|[\s,;]+$/g, '')
      .slice(0, GUEST_NAME_MAX)
    const key = `${name.toLowerCase()}|${phone}`

    if (!name || seen.has(key)) continue

    seen.add(key)
    guests.push({ name, phone })
  }

  return guests
}

export function buildGuestLink(origin: string, slug: string, name: string): string {
  return `${origin.replace(/\/+$/, '')}/${slug}?${new URLSearchParams({ to: name })}`
}

export function buildGuestMessage(
  template: string,
  values: { nama: string, pasangan: string, link: string },
): string {
  // Satu kali lintasan: nama tamu yang memuat `{link}` tidak ikut diganti.
  return template.replace(/\{(nama|pasangan|link)\}/g, (_, key: keyof typeof values) => values[key])
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
