import { readBody } from 'h3'
import type { H3Event } from 'h3'
import { z } from 'zod'
import { createApiError } from '../api-response'

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email wajib diisi.')
  .max(255, 'Email terlalu panjang.')
  .email('Format email tidak valid.')

const passwordSchema = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(128, 'Password maksimal 128 karakter.')

export const loginBodySchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Password wajib diisi.').max(128, 'Password maksimal 128 karakter.'),
  })
  .strict()

/**
 * Token email (verifikasi / reset password).
 *
 * Token dibuat server sebagai 32 byte acak base64url (43 karakter). Batas di
 * sini hanya sanity check bentuk; keabsahan sesungguhnya selalu diperiksa
 * lewat hash di database. Karakter dibatasi pada alfabet base64url agar token
 * yang jelas rusak ditolak sebelum menyentuh database.
 */
const emailTokenSchema = z
  .string()
  .trim()
  .min(32, 'Token tidak valid.')
  .max(128, 'Token tidak valid.')
  .regex(/^[A-Za-z0-9_-]+$/, 'Token tidak valid.')

export const verifyEmailBodySchema = z
  .object({
    token: emailTokenSchema,
  })
  .strict()

export const resendVerificationBodySchema = z
  .object({
    email: emailSchema,
  })
  .strict()

export const forgotPasswordBodySchema = z
  .object({
    email: emailSchema,
  })
  .strict()

/**
 * Reset password: token + password baru.
 *
 * Password baru memakai aturan yang sama dengan registrasi (minimal 8, maksimal
 * 128 karakter) agar kebijakan konsisten. `passwordConfirm` opsional dan bila
 * diisi wajib sama — pemeriksaan silang dilakukan di handler karena
 * membutuhkan dua field sekaligus.
 */
export const resetPasswordBodySchema = z
  .object({
    token: emailTokenSchema,
    password: passwordSchema,
    passwordConfirm: passwordSchema.optional(),
  })
  .strict()
  .refine(
    value => value.passwordConfirm === undefined || value.passwordConfirm === value.password,
    { path: ['passwordConfirm'], message: 'Konfirmasi password tidak sama.' },
  )

export type LoginBody = z.infer<typeof loginBodySchema>
export type VerifyEmailBody = z.infer<typeof verifyEmailBodySchema>
export type ResendVerificationBody = z.infer<typeof resendVerificationBodySchema>
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>

function formatIssues(issues: z.ZodIssue[]): Array<{ path: string, message: string }> {
  return issues.map(issue => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '(body)',
    message: issue.message,
  }))
}

/**
 * Membaca body JSON dan memvalidasinya secara strict. Detail error hanya berisi
 * path dan pesan validasi, tidak pernah nilai body (yang mungkin berisi password).
 */
export async function readStrictJson<T>(event: H3Event, schema: z.ZodType<T>): Promise<T> {
  let body: unknown

  try {
    body = await readBody(event)
  }
  catch {
    throw createApiError(400, 'INVALID_JSON', 'Body permintaan harus berupa JSON yang valid.')
  }

  const result = schema.safeParse(body)

  if (!result.success) {
    throw createApiError(
      400,
      'VALIDATION_ERROR',
      'Data permintaan tidak valid.',
      { fields: formatIssues(result.error.issues) },
    )
  }

  return result.data
}

/** Normalisasi email yang sama dengan schema agar konsisten di seluruh service. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
