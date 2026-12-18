import { pgEnum } from 'drizzle-orm/pg-core'

/**
 * Role pengguna platform:
 * - super_admin: kendali penuh platform, termasuk pengelolaan akun staff
 * - admin: pengelola operasional (katalog template, undangan, RSVP, media)
 *
 * Tidak ada role customer: undangan milik tamu dikelola sepenuhnya oleh staff,
 * sedangkan tamu mengakses undangan lewat endpoint publik (slug).
 *
 * Nilai baru ditambahkan di akhir agar sesuai dengan semantik
 * `ALTER TYPE ... ADD VALUE` PostgreSQL tanpa BEFORE/AFTER.
 */
export const userRoleEnum = pgEnum('user_role', ['admin', 'super_admin'])

/** Status siklus hidup undangan digital. */
export const invitationStatusEnum = pgEnum('invitation_status', [
  'draft',
  'published',
  'archived',
  'expired',
])

/** Status pemesanan undangan. */
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'paid',
  'processing',
  'completed',
  'cancelled',
  'refunded',
])

/**
 * Konfirmasi kehadiran tamu pada RSVP.
 *
 * `ragu` ditambahkan sebagai nilai ketiga (aditif) agar tamu yang belum pasti
 * tetap bisa mengirim ucapan tanpa dipaksa memilih hadir/tidak hadir.
 */
export const rsvpAttendanceEnum = pgEnum('rsvp_attendance', ['hadir', 'tidak_hadir', 'ragu'])

/**
 * Aktivitas sensitif staff yang dicatat pada `admin_audit_logs`.
 */
export const adminAuditActionEnum = pgEnum('admin_audit_action', [
  'auth.login_success',
  'auth.login_failed',
  'auth.logout',
  'auth.email_verified',
  'auth.password_reset_requested',
  'auth.password_reset_completed',
  'staff.create',
  'staff.status_change',
  'staff.role_change',
  'staff.delete',
  'invitation.create',
  'invitation.status_change',
  'invitation.publish',
  'invitation.unpublish',
  'invitation.delete',
  'platform.config_change',
])

export type UserRole = (typeof userRoleEnum.enumValues)[number]
export type AdminAuditAction = (typeof adminAuditActionEnum.enumValues)[number]
export type InvitationStatus = (typeof invitationStatusEnum.enumValues)[number]
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number]
export type RsvpAttendance = (typeof rsvpAttendanceEnum.enumValues)[number]
