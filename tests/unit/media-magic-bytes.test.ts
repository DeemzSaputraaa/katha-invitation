import { describe, expect, it } from 'vitest'
import {
  detectMediaCandidates,
  MAGIC_BYTES_PROBE_SIZE,
  verifyMagicBytes,
} from '../../server/utils/media/magic-bytes'

/** Byte awal file nyata (potongan header), cukup untuk sniffing. */
const SAMPLES = {
  jpeg: new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01]),
  png: new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D]),
  gif: new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00]),
  webp: new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  ]),
  wav: new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00,
    0x57, 0x41, 0x56, 0x45, 0x66, 0x6D, 0x74, 0x20,
  ]),
  mp3: new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xFB]),
  ogg: new Uint8Array([0x4F, 0x67, 0x67, 0x53, 0x00, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]),
  webm: new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x86, 0x81, 0x01, 0x42, 0xF7, 0x81]),
  /** MP4: box size + 'ftyp' + brand 'isom'. */
  mp4: new Uint8Array([
    0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70,
    0x69, 0x73, 0x6F, 0x6D, 0x00, 0x00, 0x02, 0x00,
    0x69, 0x73, 0x6F, 0x6D, 0x69, 0x73, 0x6F, 0x32,
  ]),
  /** QuickTime: brand 'qt  '. */
  mov: new Uint8Array([
    0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70,
    0x71, 0x74, 0x20, 0x20, 0x00, 0x00, 0x00, 0x00,
  ]),
  /** M4A audio: brand 'M4A '. */
  m4a: new Uint8Array([
    0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70,
    0x4D, 0x34, 0x41, 0x20, 0x00, 0x00, 0x00, 0x00,
  ]),
  /** AVIF: brand 'avif'. */
  avif: new Uint8Array([
    0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70,
    0x61, 0x76, 0x69, 0x66, 0x00, 0x00, 0x00, 0x00,
  ]),
  /** HTML yang menyamar sebagai gambar. */
  html: new TextEncoder().encode('<!DOCTYPE html><html><body>pwned</body></html>'),
  /** Teks polos. */
  text: new TextEncoder().encode('ini bukan media sama sekali'),
} as const

describe('magic bytes media', () => {
  it('mengenali gambar yang didukung', () => {
    expect(verifyMagicBytes(SAMPLES.jpeg, 'image/jpeg')?.kind).toBe('image')
    expect(verifyMagicBytes(SAMPLES.png, 'image/png')?.kind).toBe('image')
    expect(verifyMagicBytes(SAMPLES.gif, 'image/gif')?.kind).toBe('image')
    expect(verifyMagicBytes(SAMPLES.webp, 'image/webp')?.kind).toBe('image')
    expect(verifyMagicBytes(SAMPLES.avif, 'image/avif')?.kind).toBe('image')
  })

  it('mengenali video yang didukung', () => {
    expect(verifyMagicBytes(SAMPLES.mp4, 'video/mp4')?.kind).toBe('video')
    expect(verifyMagicBytes(SAMPLES.mov, 'video/quicktime')?.kind).toBe('video')
    expect(verifyMagicBytes(SAMPLES.webm, 'video/webm')?.kind).toBe('video')
    expect(verifyMagicBytes(SAMPLES.ogg, 'video/ogg')?.kind).toBe('video')
  })

  it('mengenali audio yang didukung', () => {
    expect(verifyMagicBytes(SAMPLES.mp3, 'audio/mpeg')?.kind).toBe('audio')
    expect(verifyMagicBytes(SAMPLES.mp3, 'audio/mp3')?.kind).toBe('audio')
    expect(verifyMagicBytes(SAMPLES.wav, 'audio/wav')?.kind).toBe('audio')
    expect(verifyMagicBytes(SAMPLES.wav, 'audio/x-wav')?.kind).toBe('audio')
    expect(verifyMagicBytes(SAMPLES.ogg, 'audio/ogg')?.kind).toBe('audio')
    expect(verifyMagicBytes(SAMPLES.m4a, 'audio/mp4')?.kind).toBe('audio')
  })

  it('menolak file dengan MIME palsu (HTML diklaim PNG)', () => {
    expect(verifyMagicBytes(SAMPLES.html, 'image/png')).toBeNull()
    expect(verifyMagicBytes(SAMPLES.text, 'image/jpeg')).toBeNull()
    expect(verifyMagicBytes(SAMPLES.text, 'video/mp4')).toBeNull()
    expect(verifyMagicBytes(SAMPLES.text, 'audio/mpeg')).toBeNull()
  })

  it('menolak gambar asli yang diklaim video', () => {
    expect(verifyMagicBytes(SAMPLES.png, 'video/mp4')).toBeNull()
    expect(verifyMagicBytes(SAMPLES.jpeg, 'audio/mpeg')).toBeNull()
  })

  it('menolak isi kosong', () => {
    expect(verifyMagicBytes(new Uint8Array(), 'image/png')).toBeNull()
    expect(detectMediaCandidates(new Uint8Array())).toEqual([])
  })

  it('mengembalikan beberapa kandidat untuk container ambigu (Ogg)', () => {
    const candidates = detectMediaCandidates(SAMPLES.ogg)
    expect(candidates.map(candidate => candidate.mimeType)).toEqual(['audio/ogg', 'video/ogg'])
  })

  it('mengenali brand MP4 minor lewat compatible brands', () => {
    const unknownMajor = new Uint8Array([
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70,
      // brand mayor tidak dikenal
      0x78, 0x78, 0x78, 0x78, 0x00, 0x00, 0x00, 0x00,
      // compatible brand 'mp42'
      0x6D, 0x70, 0x34, 0x32,
    ])

    expect(verifyMagicBytes(unknownMajor, 'video/mp4')?.mimeType).toBe('video/mp4')
  })

  it('ukuran probe cukup untuk semua format yang didukung', () => {
    for (const sample of Object.values(SAMPLES)) {
      expect(sample.byteLength).toBeLessThanOrEqual(MAGIC_BYTES_PROBE_SIZE)
    }
  })
})
