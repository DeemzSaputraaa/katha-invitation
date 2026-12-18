import { z } from 'zod'
import { adminAuditActionEnum } from '../../database/schema'

const dateQuerySchema = z
  .string()
  .trim()
  .min(1, 'Tanggal tidak boleh kosong.')
  .max(40, 'Tanggal terlalu panjang.')
  .refine(value => !Number.isNaN(new Date(value).getTime()), 'Format tanggal tidak valid.')

/**
 * Validasi query audit log. Semua filter diproses di server; client tidak
 * dapat meminta urutan atau kolom lain.
 */
export const auditLogQuerySchema = z
  .object({
    page: z.coerce.number().int('Halaman harus bilangan bulat.').min(1).max(100_000).default(1),
    pageSize: z.coerce.number().int('Ukuran halaman harus bilangan bulat.').min(1).max(100).default(20),
    actor: z.string().trim().min(1).max(120).optional(),
    action: z.enum(adminAuditActionEnum.enumValues).optional(),
    targetType: z.string().trim().min(1).max(40).optional(),
    from: dateQuerySchema.optional(),
    to: dateQuerySchema.optional(),
  })
  .strict()

export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>

/**
 * Mengubah input tanggal menjadi Date. Nilai `YYYY-MM-DD` pada `to` diperluas
 * sampai akhir hari agar rentang inklusif.
 */
export function parseAuditDate(value: string | undefined, endOfDay: boolean): Date | undefined {
  if (!value) {
    return undefined
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`)
  }

  return new Date(value)
}
