/**
 * Template email Katha.
 *
 * Semua email memakai satu layout bersama agar identitas visual konsisten:
 * - palet sama dengan `app/assets/css/main.css` (putih, oranye, hijau);
 * - tipografi serif untuk judul, sans untuk isi;
 * - layout tabel + inline style karena banyak klien email (Gmail, Outlook)
 *   tidak mendukung stylesheet eksternal maupun flexbox;
 * - lebar maksimum 600px, satu kolom, tanpa gambar eksternal sehingga email
 *   tidak rusak saat gambar diblokir.
 *
 * Setiap template mengembalikan `html` DAN `text`. Versi teks wajib ada:
 * sebagian klien menampilkannya, dan email multipart lebih kecil risiko
 * masuk spam.
 */

/** Palet Katha (selaras dengan `app/assets/css/main.css`). */
const COLORS = {
  brand: '#c9480f',
  brandDeep: '#9e3a0c',
  paper: '#ffffff',
  cream: '#f7edda',
  paperDeep: '#f7f2ea',
  gold: '#ffa74f',
  goldDeep: '#2e4b3c',
  ink: '#2b2320',
  inkSoft: '#57534e',
  inkMute: '#78716c',
  line: '#e7e5e4',
} as const

const FONT_SERIF = '\'Fraunces\', ui-serif, Georgia, \'Times New Roman\', serif'
const FONT_SANS = '\'Plus Jakarta Sans\', ui-sans-serif, -apple-system, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif'

export interface RenderedEmail {
  html: string
  text: string
}

/**
 * Escape untuk konteks HTML teks maupun atribut.
 * Nilai yang masuk template hanya nama pengguna dan URL internal yang sudah
 * dibentuk server, tetapi escaping tetap dilakukan agar nama seperti
 * `<script>` tidak pernah merusak struktur email.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

interface LayoutInput {
  /** Teks preheader: cuplikan yang tampil di daftar inbox. */
  preheader: string
  /** Judul utama (serif). */
  heading: string
  /** Paragraf/isi; sudah berupa HTML tepercaya dari template. */
  bodyHtml: string
  /** Tombol utama; opsional. */
  cta?: { label: string, url: string }
  /** Catatan kecil di bawah tombol (mis. masa berlaku tautan). */
  note?: string
  /** Baris tambahan di footer (mis. alamat, alasan email dikirim). */
  footerNote?: string
}

function renderButton(label: string, url: string): string {
  const safeUrl = escapeHtml(url)
  const safeLabel = escapeHtml(label)

  return `
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;">
              <tr>
                <td align="center" bgcolor="${COLORS.brand}" style="border-radius:10px;">
                  <a href="${safeUrl}"
                     style="display:inline-block;padding:14px 28px;font-family:${FONT_SANS};font-size:15px;font-weight:600;letter-spacing:0.01em;color:#ffffff;text-decoration:none;border-radius:10px;">
                    ${safeLabel}
                  </a>
                </td>
              </tr>
            </table>`
}

function renderLayout(input: LayoutInput): string {
  const cta = input.cta ? renderButton(input.cta.label, input.cta.url) : ''
  const note = input.note
    ? `
            <p style="margin:20px 0 0;font-family:${FONT_SANS};font-size:13px;line-height:1.6;color:${COLORS.inkMute};">
              ${input.note}
            </p>`
    : ''
  const footerNote = input.footerNote
    ? `
              <p style="margin:0 0 6px;font-family:${FONT_SANS};font-size:12px;line-height:1.6;color:${COLORS.inkMute};">
                ${input.footerNote}
              </p>`
    : ''

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(input.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.paperDeep};">
  <!-- Preheader: tidak tampil di body, hanya di daftar inbox. -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(input.preheader)}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="background-color:${COLORS.paperDeep};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
               style="max-width:600px;background-color:${COLORS.paper};border:1px solid ${COLORS.line};border-radius:16px;overflow:hidden;">

          <!-- Kepala: wordmark Katha -->
          <tr>
            <td style="background-color:${COLORS.brandDeep};padding:26px 32px;">
              <span style="font-family:${FONT_SERIF};font-size:22px;font-weight:600;letter-spacing:0.02em;color:#ffffff;">
                Katha
              </span>
              <span style="font-family:${FONT_SANS};font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:${COLORS.gold};display:block;margin-top:6px;">
                Undangan Digital
              </span>
            </td>
          </tr>

          <!-- Garis aksen tipis: pengganti gradasi di klien email. -->
          <tr>
            <td style="height:3px;background-color:${COLORS.gold};font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Isi -->
          <tr>
            <td style="padding:36px 32px 32px;">
              <h1 style="margin:0 0 18px;font-family:${FONT_SERIF};font-size:24px;line-height:1.3;font-weight:600;color:${COLORS.ink};">
                ${escapeHtml(input.heading)}
              </h1>
              ${input.bodyHtml}${cta}${note}
            </td>
          </tr>

          <!-- Kaki -->
          <tr>
            <td style="background-color:${COLORS.cream};padding:24px 32px;border-top:1px solid ${COLORS.line};">
              ${footerNote}
              <p style="margin:0;font-family:${FONT_SANS};font-size:12px;line-height:1.6;color:${COLORS.inkMute};">
                Email ini dikirim otomatis oleh Katha. Mohon tidak membalas email ini.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function paragraph(html: string): string {
  return `
              <p style="margin:0 0 16px;font-family:${FONT_SANS};font-size:15px;line-height:1.7;color:${COLORS.inkSoft};">
                ${html}
              </p>`
}

export interface VerifyEmailTemplateInput {
  /** Nama tampilan pengguna; boleh kosong. */
  userName?: string | null
  /** URL verifikasi lengkap (sudah termasuk token). */
  verifyUrl: string
  /** Masa berlaku tautan dalam jam. */
  expiresInHours: number
}

/**
 * Email verifikasi alamat email.
 * Token TIDAK pernah dimasukkan ke dalam teks selain sebagai bagian URL.
 */
export function renderVerifyEmailTemplate(input: VerifyEmailTemplateInput): RenderedEmail {
  const greeting = input.userName
    ? `Halo ${escapeHtml(input.userName)},`
    : 'Halo,'
  const expires = `${input.expiresInHours} jam`

  const bodyHtml = [
    paragraph(greeting),
    paragraph('Terima kasih telah membuat akun di <strong style="color:' + COLORS.ink + ';">Katha</strong>. Satu langkah lagi: konfirmasi alamat email Anda agar akun dapat digunakan.'),
    paragraph('Klik tombol di bawah untuk memverifikasi. Tautan ini berlaku selama <strong style="color:' + COLORS.ink + ';">' + escapeHtml(expires) + '</strong> dan hanya dapat dipakai satu kali.'),
  ].join('')

  const html = renderLayout({
    preheader: `Konfirmasi email Anda untuk mengaktifkan akun Katha (berlaku ${expires}).`,
    heading: 'Konfirmasi alamat email',
    bodyHtml,
    cta: { label: 'Verifikasi Email', url: input.verifyUrl },
    note: 'Jika tombol tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br>'
      + `<span style="color:${COLORS.goldDeep};word-break:break-all;">${escapeHtml(input.verifyUrl)}</span>`,
    footerNote: 'Anda menerima email ini karena ada pendaftaran akun dengan alamat ini. Jika bukan Anda, abaikan saja email ini — akun tidak akan aktif.',
  })

  const text = [
    'Katha — Undangan Digital',
    '',
    greeting,
    '',
    'Terima kasih telah membuat akun di Katha. Konfirmasi alamat email Anda agar akun dapat digunakan.',
    '',
    'Buka tautan berikut untuk memverifikasi:',
    input.verifyUrl,
    '',
    `Tautan berlaku ${expires} dan hanya dapat dipakai satu kali.`,
    '',
    'Anda menerima email ini karena ada pendaftaran akun dengan alamat ini. Jika bukan Anda, abaikan saja email ini — akun tidak akan aktif.',
    '',
    'Email ini dikirim otomatis oleh Katha. Mohon tidak membalas email ini.',
  ].join('\n')

  return { html, text }
}

export interface ResetPasswordTemplateInput {
  userName?: string | null
  resetUrl: string
  expiresInMinutes: number
}

/**
 * Email reset password.
 * Tidak pernah menyertakan password lama maupun password baru.
 */
export function renderResetPasswordTemplate(input: ResetPasswordTemplateInput): RenderedEmail {
  const greeting = input.userName
    ? `Halo ${escapeHtml(input.userName)},`
    : 'Halo,'
  const expires = `${input.expiresInMinutes} menit`

  const bodyHtml = [
    paragraph(greeting),
    paragraph('Kami menerima permintaan untuk mengatur ulang password akun Katha Anda. Klik tombol di bawah untuk membuat password baru.'),
    paragraph('Tautan ini berlaku selama <strong style="color:' + COLORS.ink + ';">' + escapeHtml(expires) + '</strong> dan hanya dapat dipakai satu kali.'),
    paragraph('Demi keamanan, semua sesi login Anda yang lain akan diakhiri setelah password berhasil diubah.'),
  ].join('')

  const html = renderLayout({
    preheader: `Atur ulang password akun Katha Anda (tautan berlaku ${expires}).`,
    heading: 'Atur ulang password',
    bodyHtml,
    cta: { label: 'Buat Password Baru', url: input.resetUrl },
    note: 'Jika tombol tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br>'
      + `<span style="color:${COLORS.goldDeep};word-break:break-all;">${escapeHtml(input.resetUrl)}</span>`,
    footerNote: 'Jika Anda tidak meminta pengaturan ulang password, abaikan email ini. Password Anda tidak akan berubah dan akun tetap aman.',
  })

  const text = [
    'Katha — Undangan Digital',
    '',
    greeting,
    '',
    'Kami menerima permintaan untuk mengatur ulang password akun Katha Anda.',
    'Buka tautan berikut untuk membuat password baru:',
    input.resetUrl,
    '',
    `Tautan berlaku ${expires} dan hanya dapat dipakai satu kali.`,
    'Demi keamanan, semua sesi login Anda yang lain akan diakhiri setelah password berhasil diubah.',
    '',
    'Jika Anda tidak meminta pengaturan ulang password, abaikan email ini. Password Anda tidak akan berubah dan akun tetap aman.',
    '',
    'Email ini dikirim otomatis oleh Katha. Mohon tidak membalas email ini.',
  ].join('\n')

  return { html, text }
}

export interface AdminNotificationRow {
  label: string
  value: string
}

export interface AdminNotificationTemplateInput {
  /** Ringkasan satu baris untuk subjek dan preheader. */
  summary: string
  /** Judul di dalam email. */
  heading: string
  /** Baris data ringkas (label → nilai). */
  rows?: AdminNotificationRow[]
  /** Keterangan tambahan bebas (sudah HTML tepercaya). */
  bodyHtml?: string
  /** Tautan ke halaman admin terkait. */
  actionUrl?: string
  actionLabel?: string
  /** Waktu kejadian (sudah diformat). */
  occurredAt: string
}

/**
 * Notifikasi untuk admin.
 *
 * Template ini sengaja TIDAK memuat token, password, atau isi pesan customer.
 * Hanya metadata operasional yang dibutuhkan admin untuk menindaklanjuti.
 */
export function renderAdminNotificationTemplate(input: AdminNotificationTemplateInput): RenderedEmail {
  const rows = (input.rows ?? [])
    .map(row => `
              <tr>
                <td style="padding:8px 0;font-family:${FONT_SANS};font-size:13px;line-height:1.5;color:${COLORS.inkMute};width:38%;vertical-align:top;">
                  ${escapeHtml(row.label)}
                </td>
                <td style="padding:8px 0;font-family:${FONT_SANS};font-size:13px;line-height:1.5;color:${COLORS.ink};vertical-align:top;">
                  ${escapeHtml(row.value)}
                </td>
              </tr>`)
    .join('')

  const table = rows
    ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                     style="margin:0 0 20px;border-top:1px solid ${COLORS.line};border-bottom:1px solid ${COLORS.line};">
                ${rows}
              </table>`
    : ''

  const extra = input.bodyHtml ? paragraph(input.bodyHtml) : ''
  const occurred = paragraph(`<span style="color:${COLORS.inkMute};">Waktu: ${escapeHtml(input.occurredAt)}</span>`)

  const html = renderLayout({
    preheader: input.summary,
    heading: input.heading,
    bodyHtml: `${paragraph(escapeHtml(input.summary))}${table}${extra}${occurred}`,
    cta: input.actionUrl && input.actionLabel
      ? { label: input.actionLabel, url: input.actionUrl }
      : undefined,
    footerNote: 'Notifikasi otomatis untuk tim operasional Katha.',
  })

  const textRows = (input.rows ?? [])
    .map(row => `${row.label}: ${row.value}`)
    .join('\n')

  const text = [
    'Katha — Notifikasi Admin',
    '',
    input.summary,
    '',
    textRows,
    '',
    `Waktu: ${input.occurredAt}`,
    ...(input.actionUrl ? ['', `Tindak lanjut: ${input.actionUrl}`] : []),
    '',
    'Notifikasi otomatis untuk tim operasional Katha.',
  ].filter(line => line !== undefined).join('\n')

  return { html, text }
}
