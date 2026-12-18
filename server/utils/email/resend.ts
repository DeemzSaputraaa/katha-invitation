/**
 * Klien Resend minimal berbasis REST (`fetch`), tanpa SDK.
 *
 * Alasan tidak memakai SDK resmi:
 * - SDK menambah dependency Node-only yang memperbesar bundle Workers.
 * - Kebutuhan kita hanya satu endpoint (`POST /emails`), sehingga `fetch` cukup
 *   dan berjalan di Node maupun workerd.
 */

export interface EmailRecipient {
  email: string
  name?: string
}

export interface OutgoingEmail {
  to: EmailRecipient | EmailRecipient[]
  subject: string
  html: string
  text: string
  /** Alamat balasan; opsional. */
  replyTo?: string
  /** Tag untuk analitik Resend (bukan data pribadi). */
  tags?: Array<{ name: string, value: string }>
}

export interface EmailDeliveryResult {
  /** `true` bila Resend menerima email (HTTP 2xx). */
  delivered: boolean
  /** ID pesan dari Resend, bila ada. */
  providerMessageId: string | null
  /** Kode error yang aman ditampilkan/dilog (tanpa isi pesan penyedia). */
  errorCode: string | null
  /** Status HTTP penyedia, bila ada. */
  status: number | null
}

/** Batas aman: email di atas ini ditolak sebelum dikirim. */
export const EMAIL_HTML_MAX_BYTES = 256 * 1024
export const EMAIL_SUBJECT_MAX_LENGTH = 200

const RESEND_ENDPOINT = 'https://api.resend.com/emails'

/**
 * Alamat email divalidasi secara konservatif.
 *
 * Validasi ketat penuh (RFC 5322) tidak realistis; yang penting adalah menolak
 * input yang jelas salah dan mencegah header injection (CR/LF) serta karakter
 * yang bisa merusak struktur alamat.
 */
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:]+@[^\s@<>()[\]\\,;:]+\.[^\s@<>()[\]\\,;:]{2,}$/
const MAX_EMAIL_LENGTH = 254

/**
 * Mendeteksi karakter kontrol (CR, LF, NUL, dan kontrol C0/DEL).
 *
 * Ditulis sebagai pemeriksaan kode karakter, bukan regex dengan escape
 * `\u0000-\u001F`, agar maksudnya jelas dan tidak memicu aturan lint
 * `no-control-regex`.
 */
function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)

    if (code < 0x20 || code === 0x7F) {
      return true
    }
  }

  return false
}

export function isValidEmailAddress(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }

  const trimmed = value.trim()

  if (trimmed.length === 0 || trimmed.length > MAX_EMAIL_LENGTH) {
    return false
  }

  // Tolak CR/LF dan karakter kontrol untuk mencegah header injection.
  if (hasControlCharacters(trimmed)) {
    return false
  }

  return EMAIL_PATTERN.test(trimmed)
}

/** Normalisasi alamat untuk perbandingan/penyimpanan. */
export function normalizeEmailAddress(value: string): string {
  return value.trim().toLowerCase()
}

function escapeDisplayName(value: string): string {
  // Nama tampilan tidak boleh mengandung karakter yang merusak header From.
  return value.replace(/["\\\r\n<>]/g, '').trim()
}

function formatAddress(recipient: EmailRecipient): string {
  const email = recipient.email.trim()

  if (!recipient.name) {
    return email
  }

  const name = escapeDisplayName(recipient.name)
  return name ? `${name} <${email}>` : email
}

function toRecipientList(to: OutgoingEmail['to']): EmailRecipient[] {
  return Array.isArray(to) ? to : [to]
}

export interface SendEmailOptions {
  apiKey: string
  fromEmail: string
  fromName: string
  timeoutMs?: number
  /** Override endpoint untuk test. */
  endpoint?: string
}

/**
 * Mengirim satu email lewat Resend.
 *
 * Tidak pernah melempar error jaringan ke pemanggil: kegagalan dikembalikan
 * sebagai hasil terstruktur agar alur registrasi/reset password tidak gagal
 * hanya karena penyedia email sedang bermasalah. Pemanggil yang memutuskan
 * apakah kegagalan perlu dicatat atau ditampilkan.
 */
export async function sendEmailViaResend(
  email: OutgoingEmail,
  options: SendEmailOptions,
): Promise<EmailDeliveryResult> {
  const recipients = toRecipientList(email.to)

  if (recipients.length === 0) {
    return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_NO_RECIPIENT', status: null }
  }

  for (const recipient of recipients) {
    if (!isValidEmailAddress(recipient.email)) {
      return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_INVALID_RECIPIENT', status: null }
    }
  }

  if (!options.apiKey) {
    return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_NOT_CONFIGURED', status: null }
  }

  const subject = email.subject.trim()

  if (!subject || subject.length > EMAIL_SUBJECT_MAX_LENGTH || /[\r\n]/.test(subject)) {
    return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_INVALID_SUBJECT', status: null }
  }

  if (!email.html || !email.text) {
    return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_EMPTY_BODY', status: null }
  }

  if (Buffer.byteLength(email.html, 'utf8') > EMAIL_HTML_MAX_BYTES) {
    return { delivered: false, providerMessageId: null, errorCode: 'EMAIL_BODY_TOO_LARGE', status: null }
  }

  const payload = {
    from: formatAddress({ email: options.fromEmail, name: options.fromName }),
    to: recipients.map(recipient => formatAddress(recipient)),
    subject,
    html: email.html,
    text: email.text,
    ...(email.replyTo && isValidEmailAddress(email.replyTo) ? { reply_to: email.replyTo } : {}),
    ...(email.tags?.length ? { tags: email.tags } : {}),
  }

  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? 10_000
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(options.endpoint ?? RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${options.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    if (!response.ok) {
      // Body error penyedia TIDAK pernah diteruskan ke client karena bisa
      // memuat alamat email atau detail akun. Hanya kode status yang dipakai.
      return {
        delivered: false,
        providerMessageId: null,
        errorCode: classifyProviderError(response.status),
        status: response.status,
      }
    }

    const body = await response.json().catch(() => null) as { id?: unknown } | null
    const messageId = typeof body?.id === 'string' ? body.id : null

    return { delivered: true, providerMessageId: messageId, errorCode: null, status: response.status }
  }
  catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    return {
      delivered: false,
      providerMessageId: null,
      errorCode: aborted ? 'EMAIL_TIMEOUT' : 'EMAIL_NETWORK_ERROR',
      status: null,
    }
  }
  finally {
    clearTimeout(timer)
  }
}

/**
 * Memetakan status HTTP Resend ke kode internal yang stabil.
 * Kode ini aman dicatat di log dan tidak membocorkan detail penyedia.
 */
function classifyProviderError(status: number): string {
  if (status === 401 || status === 403) {
    return 'EMAIL_AUTH_FAILED'
  }

  if (status === 422 || status === 400) {
    return 'EMAIL_REJECTED'
  }

  if (status === 429) {
    return 'EMAIL_RATE_LIMITED'
  }

  if (status >= 500) {
    return 'EMAIL_PROVIDER_UNAVAILABLE'
  }

  return 'EMAIL_SEND_FAILED'
}
