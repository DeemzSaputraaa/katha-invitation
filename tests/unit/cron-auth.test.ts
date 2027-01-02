import { describe, expect, it } from 'vitest'
import { isValidCronAuthorization } from '../../server/utils/cron-auth'

const secret = 'a'.repeat(32)

describe('isValidCronAuthorization', () => {
  it('hanya menerima bearer yang sama persis', () => {
    expect(isValidCronAuthorization(`Bearer ${secret}`, secret)).toBe(true)
    expect(isValidCronAuthorization(`Bearer ${secret}x`, secret)).toBe(false)
    expect(isValidCronAuthorization(secret, secret)).toBe(false)
    expect(isValidCronAuthorization(undefined, secret)).toBe(false)
  })

  it('nonaktif bila secret kosong atau terlalu pendek', () => {
    expect(isValidCronAuthorization('Bearer ', '')).toBe(false)
    expect(isValidCronAuthorization('Bearer pendek', 'pendek')).toBe(false)
  })
})
