/**
 * Manifest ornamen bunga hero Yusuf & Anggi.
 *
 * Aset berada di `public/images/templates/yusuf-anggi/florals/`. Semuanya
 * kanvas 1080×1080 transparan dengan komposisi yang menempel di sisi KANAN
 * dan di tepi BAWAH kanvas (`bunga-4` sudah diekstrak alpha-nya dari latar
 * putih, tapi kontennya juga menempel tepi bawah).
 *
 * Karena itu penempatan memakai tambatan `bottom` + `right`, bukan `top` +
 * `left`: dengan `bottom: 0` seluruh bunga rata menempel dasar hero, dan
 * dengan `right: 0` konten (yang menempel sisi kanan kanvas) pas di tepi
 * kanan hero tanpa terpotong.
 *
 * Hero memakai daftar ini dua kali: sisi kanan apa adanya, sisi kiri dengan
 * pencerminan horizontal (`scaleX(-1)`), sehingga komposisinya simetris.
 *
 * Susunannya sengaja TIDAK rata supaya tidak monoton. Ritmenya dari tepi ke
 * tengah:
 *
 *   sudut            jeda          dalam         tengah
 *   ████████         ····          ████          ·
 *   ██████ (padat)   ····          ██ (ringan)   ·   (kosong)
 *
 *   - Gugus sudut: 5 bunga berlapis, yang tertinggi & terbesar.
 *   - Jeda: sengaja dikosongkan supaya mata punya tempat istirahat.
 *   - Gugus dalam: 3 bunga kecil, lebih transparan, menjulur ke tengah.
 *   - Tengah hero dibiarkan kosong (hanya ujung daun paling tipis).
 *
 * Variasinya dijaga di empat hal: `w` (46% → 15%), `tilt` (‑20° → +18°,
 * bergantian ke dalam/luar), `right` (jarak tidak rata), dan `opacity`
 * (makin ke tengah makin tipis supaya pertemuan cermin tidak berat).
 *
 * `right`/`bottom`/`w` semuanya dalam persen area hero.
 */
export interface YusufAnggiSway {
  /** Bentuk gerakan: `sway` (ayun murni), `nod` (ayun + angguk), `drift` (ayun + geser). */
  kind: 'sway' | 'nod' | 'drift'
  /** Amplitudo ayun (derajat). */
  deg: number
  /** Durasi satu siklus penuh (detik). */
  dur: number
  /**
   * Offset waktu (detik). Nilai negatif membuat animasi mulai di tengah
   * siklus, sehingga tiap bunga punya fase berbeda dan tidak goyang serempak.
   */
  delay: number
}

export interface YusufAnggiFloral {
  src: string
  /** Jarak tepi kanan kanvas dari tepi kanan hero (persen lebar hero). */
  right: number
  /** Jarak tepi bawah kanvas dari dasar hero (persen tinggi hero). */
  bottom: number
  /** Lebar relatif terhadap lebar hero (persen). */
  w: number
  /**
   * Kemiringan statis (derajat). Positif = miring ke kanan (ke luar untuk sisi
   * kanan), negatif = miring ke kiri (ke dalam). Sudut ini dijumlahkan dengan
   * ayunan saat goyang, jadi tiap bunga punya "sikap" sendiri.
   */
  tilt?: number
  /** Opasitas akhir (0–1). */
  opacity?: number
  /** Urutan tumpuk di dalam sisi yang sama. */
  z?: number
  /** Gerakan goyang; tiap bunga diberi nilai berbeda agar tidak seragam. */
  sway?: YusufAnggiSway
}

export const yusufAnggiFlorals: YusufAnggiFloral[] = [
  // ═══ GUGUS SUDUT (padat, tinggi, besar) ═══════════════════════════════════

  // Ranting tertinggi — puncak komposisi, condong ke luar.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-3.webp',
    right: 0,
    bottom: 0,
    w: 46,
    tilt: 11,
    opacity: 0.58,
    z: 0,
    sway: { kind: 'drift', deg: 1.6, dur: 7.4, delay: -2.1 },
  },
  // Daun lebar di bawahnya, miring ke dalam (melawan arah di atas).
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-1.webp',
    right: 5,
    bottom: 0,
    w: 32,
    tilt: -13,
    opacity: 0.5,
    z: 0,
    sway: { kind: 'nod', deg: 1.2, dur: 6.2, delay: -3.4 },
  },
  // Buket besar di sudut, miring ke dalam (menutup pangkal ranting).
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-5.webp',
    right: 0,
    bottom: 0,
    w: 40,
    tilt: -7,
    opacity: 0.72,
    z: 1,
    sway: { kind: 'sway', deg: 1.4, dur: 5.8, delay: -0.6 },
  },
  // Lotus utama: paling besar & paling tegas, miring ke luar.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-4.webp',
    right: 0,
    bottom: 0,
    w: 44,
    tilt: 6,
    opacity: 0.88,
    z: 2,
    sway: { kind: 'nod', deg: 1, dur: 9, delay: -1.8 },
  },
  // Kuncup tinggi yang menyembul di sela gugus, condong ke dalam.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-2.webp',
    right: 13,
    bottom: 0,
    w: 23,
    tilt: -17,
    opacity: 0.54,
    z: 3,
    sway: { kind: 'sway', deg: 2.4, dur: 5.2, delay: -0.9 },
  },

  // ═══ JEDA (right 17–24 dibiarkan kosong) ═════════════════════════════════

  // ═══ GUGUS DALAM (kecil, ringan, menjulur ke tengah) ═════════════════════

  // Lotus kedua: setengah ukuran, miring ke dalam, lebih transparan (jauh).
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-4.webp',
    right: 25,
    bottom: 0,
    w: 24,
    tilt: -12,
    opacity: 0.66,
    z: 2,
    sway: { kind: 'drift', deg: 2.2, dur: 6.6, delay: -3 },
  },
  // Daun sedang di belakang lotus kedua, sangat miring ke tengah.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-1.webp',
    right: 30,
    bottom: 0,
    w: 20,
    tilt: 18,
    opacity: 0.42,
    z: 0,
    sway: { kind: 'sway', deg: 1.8, dur: 8.6, delay: -1.2 },
  },
  // Kuncup kecil paling tengah, condong ke luar.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-2.webp',
    right: 35,
    bottom: 0,
    w: 15,
    tilt: 16,
    opacity: 0.4,
    z: 3,
    sway: { kind: 'drift', deg: 2, dur: 7.8, delay: -5 },
  },
  // Ujung ranting paling tipis yang menyentuh tengah hero.
  {
    src: '/images/templates/yusuf-anggi/florals/bunga-3.webp',
    right: 41,
    bottom: 0,
    w: 17,
    tilt: -20,
    opacity: 0.3,
    z: 0,
    sway: { kind: 'nod', deg: 1.5, dur: 9.6, delay: -5.4 },
  },
]
