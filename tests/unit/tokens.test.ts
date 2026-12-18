import { describe, expect, it } from 'vitest'
import {
  generateCsrfToken,
  generateOpaqueToken,
  generateSessionToken,
  hashToken,
  safeTokenEqual,
} from '../../server/utils/auth/tokens'

describe('token opaque & hashing', () => {
  it('menghasilkan session token minimal 32 byte acak', () => {
    const first = generateSessionToken()
    const second = generateSessionToken()

    expect(Buffer.from(first, 'base64url')).toHaveLength(32)
    expect(first).not.toBe(second)
  })

  it('menghasilkan CSRF token acak terpisah', () => {
    const token = generateCsrfToken()
    expect(Buffer.from(token, 'base64url')).toHaveLength(32)
    expect(token).not.toBe(generateCsrfToken())
  })

  it('hash token deterministik dan tidak menyimpan nilai mentah', () => {
    const token = generateSessionToken()
    const hashed = hashToken(token)

    expect(hashed).toMatch(/^[a-f0-9]{64}$/)
    expect(hashed).toBe(hashToken(token))
    expect(hashed).not.toContain(token)
  })

  it('perbandingan token konstan menolak nilai berbeda atau panjang berbeda', () => {
    expect(safeTokenEqual('abc', 'abc')).toBe(true)
    expect(safeTokenEqual('abc', 'abd')).toBe(false)
    expect(safeTokenEqual('abc', 'abcd')).toBe(false)
  })

  it('menolak panjang token di bawah 32 byte', () => {
    expect(() => generateOpaqueToken(16)).toThrow(/minimal 32 byte/)
    expect(() => generateOpaqueToken(32)).not.toThrow()
  })
})
