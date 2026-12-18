import { describe, expect, it } from 'vitest'
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  isArgon2idHash,
  verifyDummyPassword,
  verifyPassword,
} from '../../server/utils/auth/password'

describe('password hashing Argon2id', () => {
  it('menghasilkan hash Argon2id yang berbeda dari password mentah', async () => {
    const password = 'CorrectHorseBatteryStaple!'
    const hashed = await hashPassword(password)

    expect(hashed).toMatch(/^\$argon2id\$v=19\$/)
    expect(hashed).not.toContain(password)
    expect(isArgon2idHash(hashed)).toBe(true)
  })

  it('memakai salt acak sehingga hash password yang sama berbeda', async () => {
    const first = await hashPassword('StrongPassword123!')
    const second = await hashPassword('StrongPassword123!')

    expect(first).not.toBe(second)
  })

  it('memverifikasi password benar dan menolak password salah', async () => {
    const hashed = await hashPassword('StrongPassword123!')

    await expect(verifyPassword(hashed, 'StrongPassword123!')).resolves.toBe(true)
    await expect(verifyPassword(hashed, 'wrong-password')).resolves.toBe(false)
    await expect(verifyPassword('bukan-hash-valid', 'StrongPassword123!')).resolves.toBe(false)
    await expect(verifyPassword('', 'StrongPassword123!')).resolves.toBe(false)
  })

  it('dummy verification selalu gagal tetapi memakai hash Argon2id valid', async () => {
    expect(DUMMY_PASSWORD_HASH).toMatch(/^\$argon2id\$/)

    await expect(verifyDummyPassword('apa-saja')).resolves.toBe(false)
  })

  it('memverifikasi hash lama buatan @node-rs/argon2 tanpa migrasi data', async () => {
    // Dibuat sekali dengan @node-rs/argon2 (parameter identik) lalu disimpan
    // sebagai konstanta agar kompatibilitas hash lama terus dijaga.
    const legacyHash = '$argon2id$v=19$m=19456,t=2,p=1$fifIUn+wtgSs7lQyP74YjA$GtQTzIMPh0H6Q5bidQU3xbYr9fHGW9Oxs1yTDv0Af0Y'

    await expect(verifyPassword(legacyHash, 'LegacyPassword2026!')).resolves.toBe(true)
    await expect(verifyPassword(legacyHash, 'password-salah')).resolves.toBe(false)
  })
})
