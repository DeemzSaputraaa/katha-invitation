import { describe, expect, it } from 'vitest'
import { sanitizeAuditMetadata } from '../../server/services/admin/audit-service'

describe('sanitizeAuditMetadata', () => {
  it('membuang kunci sensitif pada level atas dan bersarang', () => {
    const result = sanitizeAuditMetadata({
      email: 'admin@katha.test',
      password: 'Secret123!',
      passwordHash: '$argon2id$hash',
      token: 'raw-token',
      sessionId: 'session-123',
      csrfToken: 'csrf-123',
      authorization: 'Bearer abc',
      cookie: 'katha_session=abc',
      apiKey: 'key-123',
      nested: {
        safe: 'ok',
        userPassword: 'hidden',
        refreshToken: 'hidden',
      },
    })

    expect(result).toEqual({
      email: 'admin@katha.test',
      nested: { safe: 'ok' },
    })
  })

  it('mempertahankan metadata aman yang relevan', () => {
    const result = sanitizeAuditMetadata({
      slug: 'budi-sinta',
      previousStatus: 'draft',
      publishedAt: '2026-10-24T01:00:00.000Z',
      count: 3,
      active: true,
      empty: null,
    })

    expect(result).toEqual({
      slug: 'budi-sinta',
      previousStatus: 'draft',
      publishedAt: '2026-10-24T01:00:00.000Z',
      count: 3,
      active: true,
      empty: null,
    })
  })

  it('mengembalikan objek kosong untuk input non-objek', () => {
    expect(sanitizeAuditMetadata('string')).toEqual({})
    expect(sanitizeAuditMetadata(null)).toEqual({})
    expect(sanitizeAuditMetadata(42)).toEqual({})
    expect(sanitizeAuditMetadata([{ safe: 'x' }])).toEqual({})
  })

  it('memotong string yang terlalu panjang', () => {
    const result = sanitizeAuditMetadata({ note: 'a'.repeat(800) })
    const note = result.note as string

    expect(note.length).toBeLessThanOrEqual(501)
    expect(note.endsWith('…')).toBe(true)
  })

  it('membatasi kedalaman objek bersarang', () => {
    const result = sanitizeAuditMetadata({
      level1: {
        level2: {
          level3: {
            tooDeep: 'hidden',
          },
        },
      },
    })

    const level1 = result.level1 as Record<string, unknown>
    const level2 = level1.level2 as Record<string, unknown>

    expect(level2.level3).toBe('[truncated]')
  })

  it('membatasi jumlah item array dan menangani Date', () => {
    const result = sanitizeAuditMetadata({
      items: Array.from({ length: 30 }, (_, index) => index),
      when: new Date('2026-10-24T01:00:00.000Z'),
    })

    expect(result.items).toHaveLength(20)
    expect(result.when).toBe('2026-10-24T01:00:00.000Z')
  })

  it('menangani referensi melingkar tanpa error', () => {
    const circular: Record<string, unknown> = { safe: 'ok' }
    circular.self = circular

    const result = sanitizeAuditMetadata({ circular })

    expect(result.circular).toEqual({ safe: 'ok', self: '[truncated]' })
  })
})
