import type { EmailDeliveryResult } from '../../utils/email/resend'
import {
  isValidEmailAddress,
  normalizeEmailAddress,
  sendEmailViaResend,
} from '../../utils/email/resend'
import type { EmailConfig } from '../../utils/email/config'
import { getEmailConfig } from '../../utils/email/config'
import {
  renderAdminNotificationTemplate,
  renderResetPasswordTemplate,
  renderVerifyEmailTemplate,
} from '../../utils/email/templates'
import type { AdminNotificationTemplateInput } from '../../utils/email/templates'

/**
 * Service email reusable.
 *
 * Prinsip:
 * 1. **Tidak pernah melempar error karena penyedia.** Semua kegagalan
 *    pengiriman dikembalikan sebagai `EmailSendOutcome` sehingga alur
 *    registrasi/reset password tidak ikut gagal ketika Resend sedang down.
 * 2. **Tidak pernah mencatat data sensitif.** Log hanya berisi jenis email,
 *    kode error internal, dan status HTTP — tanpa alamat email lengkap, token,
 *    isi pesan, atau respons mentah penyedia.
 * 3. **Selalu ada jalur non-email di development.** Tanpa `RESEND_API_KEY`,
 *    provider `disabled` membuat service mengembalikan `skipped` sehingga
 *    developer tetap bisa menguji alur lain.
 */

export type EmailKind = 'verify_email' | 'reset_password' | 'admin_notification'

export type EmailSendStatus = 'sent' | 'failed' | 'skipped'

export interface EmailSendOutcome {
  status: EmailSendStatus
  kind: EmailKind
  /** ID pesan penyedia bila berhasil; tidak pernah berisi data pribadi. */
  providerMessageId: string | null
  /** Kode error internal yang aman dicatat (`EMAIL_*`). */
  errorCode: string | null
  /** Status HTTP penyedia, bila ada. */
  httpStatus: number | null
}

/**
 * Menyamarkan alamat email untuk log: `na***@example.com`.
 * Alamat lengkap tidak pernah ditulis ke log agar tidak menjadi PII di file log
 * maupun di platform observability.
 */
function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@')

  if (!domain || !local) {
    return '***'
  }

  const visible = local.slice(0, 2)
  return `${visible}***@${domain}`
}

function logEmailFailure(kind: EmailKind, result: EmailDeliveryResult, recipient: string): void {
  // Satu baris per kegagalan, tanpa isi email. `console.warn` dipakai agar
  // terlihat di dashboard log tanpa menandai seluruh request sebagai error.
  console.warn(
    `[email] gagal mengirim kind=${kind} to=${maskEmailAddress(recipient)} `
    + `code=${result.errorCode ?? 'unknown'} status=${result.status ?? '-'}`,
  )
}

function logEmailDisabled(kind: EmailKind): void {
  const config = getEmailConfig()

  // Di production, provider `disabled` berarti konfigurasi belum lengkap.
  // Ini harus terlihat jelas, tetapi tetap bukan error fatal bagi request.
  if (config.isProduction) {
    console.error(
      `[email] provider dinonaktifkan di production; kind=${kind} tidak terkirim. `
      + 'Set RESEND_API_KEY dan EMAIL_FROM_ADDRESS.',
    )
  }
  else {
    console.info(`[email] provider disabled (dev); kind=${kind} dilewati.`)
  }
}

/** Membangun URL absolut dari base URL aplikasi + path relatif. */
export function buildAppUrl(path: string): string {
  const config = getEmailConfig()
  const base = config.appBaseUrl.replace(/\/+$/, '')
  const suffix = path.startsWith('/') ? path : `/${path}`

  return `${base}${suffix}`
}

/** Path halaman verifikasi email di aplikasi. */
export function buildVerifyEmailUrl(token: string): string {
  return buildAppUrl(`/verifikasi-email?token=${encodeURIComponent(token)}`)
}

/** Path halaman reset password di aplikasi. */
export function buildResetPasswordUrl(token: string): string {
  return buildAppUrl(`/reset-password?token=${encodeURIComponent(token)}`)
}

async function deliver(
  kind: EmailKind,
  recipient: string,
  subject: string,
  rendered: { html: string, text: string },
  config: EmailConfig,
): Promise<EmailSendOutcome> {
  if (!isValidEmailAddress(recipient)) {
    // Alamat tidak valid bukan kesalahan penyedia; jangan pernah dikirim.
    console.warn(`[email] alamat tujuan tidak valid; kind=${kind} dibatalkan.`)
    return {
      status: 'failed',
      kind,
      providerMessageId: null,
      errorCode: 'EMAIL_INVALID_RECIPIENT',
      httpStatus: null,
    }
  }

  if (config.provider === 'disabled') {
    logEmailDisabled(kind)
    return {
      status: 'skipped',
      kind,
      providerMessageId: null,
      errorCode: 'EMAIL_NOT_CONFIGURED',
      httpStatus: null,
    }
  }

  const result = await sendEmailViaResend(
    {
      to: { email: normalizeEmailAddress(recipient) },
      subject,
      html: rendered.html,
      text: rendered.text,
      ...(config.replyTo ? { replyTo: config.replyTo } : {}),
      tags: [{ name: 'kind', value: kind }],
    },
    {
      apiKey: config.apiKey,
      fromEmail: config.fromEmail,
      fromName: config.fromName,
      timeoutMs: config.timeoutMs,
    },
  )

  if (!result.delivered) {
    logEmailFailure(kind, result, recipient)
    return {
      status: 'failed',
      kind,
      providerMessageId: null,
      errorCode: result.errorCode,
      httpStatus: result.status,
    }
  }

  return {
    status: 'sent',
    kind,
    providerMessageId: result.providerMessageId,
    errorCode: null,
    httpStatus: result.status,
  }
}

export interface SendVerificationEmailInput {
  to: string
  userName?: string | null
  token: string
  expiresInHours: number
}

/** Mengirim email verifikasi. Tautan dibangun dari `APP_BASE_URL`. */
export async function sendVerificationEmail(input: SendVerificationEmailInput): Promise<EmailSendOutcome> {
  const config = getEmailConfig()
  const rendered = renderVerifyEmailTemplate({
    userName: input.userName,
    verifyUrl: buildVerifyEmailUrl(input.token),
    expiresInHours: input.expiresInHours,
  })

  return deliver(
    'verify_email',
    input.to,
    'Konfirmasi email akun Katha Anda',
    rendered,
    config,
  )
}

export interface SendResetPasswordEmailInput {
  to: string
  userName?: string | null
  token: string
  expiresInMinutes: number
}

/** Mengirim email reset password. */
export async function sendResetPasswordEmail(input: SendResetPasswordEmailInput): Promise<EmailSendOutcome> {
  const config = getEmailConfig()
  const rendered = renderResetPasswordTemplate({
    userName: input.userName,
    resetUrl: buildResetPasswordUrl(input.token),
    expiresInMinutes: input.expiresInMinutes,
  })

  return deliver(
    'reset_password',
    input.to,
    'Atur ulang password akun Katha Anda',
    rendered,
    config,
  )
}

export interface SendAdminNotificationInput extends Omit<AdminNotificationTemplateInput, 'occurredAt'> {
  /** Default: alamat `EMAIL_ADMIN_NOTIFY`. */
  to?: string
  /** Waktu kejadian; default sekarang. */
  occurredAt?: Date
}

/**
 * Mengirim notifikasi ke admin.
 *
 * Bila `EMAIL_ADMIN_NOTIFY` kosong, notifikasi dilewati (`skipped`) tanpa
 * dianggap kegagalan: instalasi tanpa tim operasional tetap berjalan normal.
 */
export async function sendAdminNotification(input: SendAdminNotificationInput): Promise<EmailSendOutcome> {
  const config = getEmailConfig()
  const recipient = (input.to ?? config.adminNotifyEmail ?? '').trim()

  if (!recipient) {
    console.info('[email] EMAIL_ADMIN_NOTIFY kosong; notifikasi admin dilewati.')
    return {
      status: 'skipped',
      kind: 'admin_notification',
      providerMessageId: null,
      errorCode: 'EMAIL_ADMIN_NOT_CONFIGURED',
      httpStatus: null,
    }
  }

  const rendered = renderAdminNotificationTemplate({
    ...input,
    occurredAt: formatOccurredAt(input.occurredAt ?? new Date()),
  })

  return deliver(
    'admin_notification',
    recipient,
    `[Katha] ${input.summary}`.slice(0, 200),
    rendered,
    config,
  )
}

/**
 * Format waktu kejadian dalam zona waktu Indonesia Barat (WIB).
 * Email dibaca manusia, jadi waktu UTC akan membingungkan operator.
 */
function formatOccurredAt(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    }).format(date)
  }
  catch {
    // Runtime tanpa data zona waktu (mis. sebagian build workerd minimal).
    return date.toISOString()
  }
}

/**
 * Mengirim beberapa email tanpa saling menunggu dan tanpa pernah melempar.
 * Dipakai saat satu kejadian memicu lebih dari satu email (mis. reset password
 * + notifikasi admin).
 */
export async function sendEmailsIndependently(
  tasks: Array<() => Promise<EmailSendOutcome>>,
): Promise<EmailSendOutcome[]> {
  const settled = await Promise.allSettled(tasks.map(task => task()))

  return settled.map((entry, index) => {
    if (entry.status === 'fulfilled') {
      return entry.value
    }

    // Seharusnya tidak terjadi karena `deliver` menangkap semua kegagalan,
    // tetapi tetap aman bila ada bug: jangan sampai menggagalkan request.
    console.error(`[email] task #${index} melempar error tak terduga.`)

    return {
      status: 'failed' as const,
      kind: 'admin_notification' as const,
      providerMessageId: null,
      errorCode: 'EMAIL_INTERNAL_ERROR',
      httpStatus: null,
    }
  })
}
