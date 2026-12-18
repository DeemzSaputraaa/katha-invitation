import { z } from 'zod'

/**
 * Kontrak RSVP publik.
 *
 * `guestName` wajib karena ucapan tanpa nama tidak bisa dipertanggungjawabkan
 * dan tidak berguna bagi pemilik undangan. `message` opsional: tamu boleh
 * hanya mengonfirmasi kehadiran tanpa menulis doa.
 *
 * `attendance` menerima tiga status: hadir, tidak hadir, dan ragu. Tamu yang
 * hadir boleh menyebut jumlah tamu (termasuk dirinya); status lain disimpan
 * dengan `guestCount: 0` oleh service.
 */
export const createRsvpBodySchema = z
  .object({
    guestName: z
      .string()
      .trim()
      .min(1, 'Nama wajib diisi.')
      .max(120, 'Nama maksimal 120 karakter.'),
    message: z
      .string()
      .trim()
      .max(1000, 'Ucapan maksimal 1000 karakter.')
      .optional()
      .default(''),
    attendance: z.enum(['hadir', 'tidak_hadir', 'ragu'], {
      message: 'Konfirmasi kehadiran wajib dipilih.',
    }),
    guestCount: z.coerce
      .number()
      .int('Jumlah tamu harus bilangan bulat.')
      .min(0, 'Jumlah tamu tidak boleh negatif.')
      .max(20, 'Jumlah tamu maksimal 20 orang.')
      .optional()
      .default(1),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.attendance === 'hadir' && value.guestCount < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['guestCount'],
        message: 'Jumlah tamu minimal 1 orang untuk tamu yang hadir.',
      })
    }
  })

export type CreateRsvpBody = z.infer<typeof createRsvpBodySchema>

/** Query feed publik. `before` adalah cursor ISO createdAt untuk paginasi. */
export const listRsvpQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(30),
    before: z.string().trim().max(40).optional(),
  })
  .strict()

export type ListRsvpQuery = z.infer<typeof listRsvpQuerySchema>

/** Moderasi admin: sembunyikan/tampilkan satu ucapan. */
export const updateRsvpBodySchema = z
  .object({
    isVisible: z.boolean(),
  })
  .strict()

export type UpdateRsvpBody = z.infer<typeof updateRsvpBodySchema>

/**
 * Query daftar moderasi lintas undangan.
 * `visibility` memfilter tampil/sembunyi, `invitationId` mempersempit ke satu
 * undangan, dan `q` mencari nama tamu, isi ucapan, atau judul undangan.
 */
export const listAdminRsvpQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(200).optional().default(60),
    visibility: z.enum(['all', 'visible', 'hidden']).optional().default('all'),
    invitationId: z.uuid('ID undangan tidak valid.').optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export type ListAdminRsvpQuery = z.infer<typeof listAdminRsvpQuerySchema>
