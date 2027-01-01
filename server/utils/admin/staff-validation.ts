import { z } from 'zod'
import { userRoleEnum } from '../../database/schema'

const nameSchema = z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama terlalu panjang.')
const passwordSchema = z.string().min(8, 'Password minimal 8 karakter.').max(128, 'Password maksimal 128 karakter.')
const roleSchema = z.enum(userRoleEnum.enumValues)

export const createStaffBodySchema = z
  .object({
    name: nameSchema,
    email: z.string().trim().toLowerCase().max(255).email('Format email tidak valid.'),
    password: passwordSchema,
    role: roleSchema,
  })
  .strict()

export const updateStaffBodySchema = z
  .object({
    name: nameSchema.optional(),
    role: roleSchema.optional(),
    isActive: z.boolean().optional(),
    password: passwordSchema.optional(),
  })
  .strict()

export type CreateStaffBody = z.infer<typeof createStaffBodySchema>
export type UpdateStaffBody = z.infer<typeof updateStaffBodySchema>
