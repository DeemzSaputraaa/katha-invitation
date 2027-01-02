/**
 * Paket undangan — satu file, mudah diubah. Harga sengaja belum ditampilkan.
 * Jangan hardcode daftar paket di component; selalu import dari sini.
 * `id` disimpan sebagai `plan_code` pada pesanan, jadi jangan diganti.
 */
export interface PricingPlan {
  id: string
  name: string
  description: string
  features: string[]
  cta: string
  highlighted?: boolean
}

export function formatRupiah(value: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(value)}`
}

export const pricingPlans: PricingPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    description: 'Untuk acara intim yang butuh undangan rapi dan cepat jadi.',
    features: [
      '1 template pilihan',
      'Informasi acara & lokasi',
      'Galeri foto (8 foto)',
      'Google Maps',
      'Hitung mundur acara',
      'Musik latar',
      'RSVP & buku tamu',
    ],
    cta: 'Pilih Basic',
  },
  {
    id: 'premium',
    name: 'Premium',
    description: 'Paling dipilih untuk pernikahan — lengkap dan personal.',
    features: [
      'Semua fitur Basic',
      'Template premium',
      'Love story',
      'Galeri foto (20 foto)',
      'Amplop digital',
      'Kustomisasi warna & font',
      'Masa aktif 1 tahun',
    ],
    cta: 'Pilih Premium',
    highlighted: true,
  },
  {
    id: 'custom',
    name: 'Custom',
    description: 'Desain khusus untuk konsep acara yang tidak biasa.',
    features: [
      'Desain dibuat khusus',
      'Request layout & motif',
      'Konsultasi desain',
      'Revisi prioritas',
      'Masa aktif 2 tahun',
    ],
    cta: 'Konsultasi Dulu',
  },
]
