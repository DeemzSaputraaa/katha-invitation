import { createHash } from 'node:crypto'
import { and, asc, desc, eq, inArray, isNull, lt, sql } from 'drizzle-orm'
import type { RsvpAttendance } from '../../database/schema'
import { invitationRsvps, invitations } from '../../database/schema'
import { getDb } from '../../utils/db'
import { createApiError } from '../../utils/api-response'
import { ownedByActor, type ActorScope } from '../../utils/admin/ownership'
import type { CreateRsvpBody, ListRsvpQuery } from '../../utils/rsvp/validation'

/** Satu baris ucapan seperti yang dikirim ke klien (tanpa kolom internal). */
export interface PublicRsvpItem {
  id: string
  guestName: string
  message: string
  attendance: RsvpAttendance
  /** Jumlah tamu yang hadir (termasuk pengirim); 0 bila tidak hadir/ragu. */
  guestCount: number
  createdAt: string
}

export interface RsvpSummary {
  hadir: number
  tidakHadir: number
  ragu: number
  total: number
}

export interface PublicRsvpFeed {
  items: PublicRsvpItem[]
  summary: RsvpSummary
  /** Cursor untuk halaman berikutnya; null bila sudah habis. */
  nextCursor: string | null
}

export interface AdminRsvpItem extends PublicRsvpItem {
  isVisible: boolean
  invitation: {
    id: string
    slug: string
    title: string
  }
}

export interface AdminRsvpListResult {
  items: AdminRsvpItem[]
  summary: RsvpSummary
  hidden: number
}

/** Query daftar moderasi lintas undangan. */
export interface AdminRsvpGlobalQuery {
  limit: number
  /** 'all' | 'visible' | 'hidden' */
  visibility: 'all' | 'visible' | 'hidden'
  /** Filter per undangan; kosong = semua undangan. */
  invitationId?: string
  /** Cari pada nama tamu, isi ucapan, atau judul undangan. */
  q?: string
}

export interface AdminRsvpGlobalResult {
  items: AdminRsvpItem[]
  totals: {
    total: number
    visible: number
    hidden: number
    hadir: number
    tidakHadir: number
    ragu: number
  }
}

/**
 * IP tidak pernah disimpan mentah. Hash dipakai untuk rate limit dan
 * investigasi spam tanpa menyimpan data pribadi yang bisa dibaca ulang.
 */
export function hashIp(ip: string): string {
  return createHash('sha256').update(ip, 'utf8').digest('hex')
}

function toPublicItem(row: {
  id: string
  guestName: string
  message: string
  attendance: RsvpAttendance
  guestCount: number
  createdAt: Date
}): PublicRsvpItem {
  return {
    id: row.id,
    guestName: row.guestName,
    message: row.message,
    attendance: row.attendance,
    guestCount: row.guestCount,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Ringkasan hitung per status kehadiran, hanya untuk baris yang tampil publik. */
async function getSummary(invitationId: string): Promise<RsvpSummary> {
  const rows = await getDb()
    .select({
      attendance: invitationRsvps.attendance,
      total: sql<number>`count(*)::int`,
    })
    .from(invitationRsvps)
    .where(and(
      eq(invitationRsvps.invitationId, invitationId),
      isNull(invitationRsvps.deletedAt),
      eq(invitationRsvps.isVisible, true),
    ))
    .groupBy(invitationRsvps.attendance)

  const hadir = Number(rows.find(row => row.attendance === 'hadir')?.total ?? 0)
  const tidakHadir = Number(rows.find(row => row.attendance === 'tidak_hadir')?.total ?? 0)
  const ragu = Number(rows.find(row => row.attendance === 'ragu')?.total ?? 0)

  return { hadir, tidakHadir, ragu, total: hadir + tidakHadir + ragu }
}

/**
 * Mencari id undangan yang boleh menerima RSVP: harus sudah dipublikasikan,
 * belum dihapus, dan belum kedaluwarsa. Undangan draft tidak boleh dibanjiri
 * ucapan sebelum benar-benar live.
 */
export async function resolvePublicInvitationId(slug: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ id: invitations.id })
    .from(invitations)
    .where(and(
      eq(invitations.status, 'published'),
      isNull(invitations.deletedAt),
      sql`lower(${invitations.slug}) = ${slug.trim().toLowerCase()}`,
      sql`(${invitations.expiresAt} is null or ${invitations.expiresAt} > now())`,
    ))
    .limit(1)

  return row?.id ?? null
}

export async function listPublicRsvps(
  invitationId: string,
  query: ListRsvpQuery,
): Promise<PublicRsvpFeed> {
  const conditions = [
    eq(invitationRsvps.invitationId, invitationId),
    isNull(invitationRsvps.deletedAt),
    eq(invitationRsvps.isVisible, true),
  ]

  if (query.before) {
    const before = new Date(query.before)

    if (Number.isNaN(before.getTime())) {
      throw createApiError(400, 'INVALID_CURSOR', 'Cursor ucapan tidak valid.')
    }

    conditions.push(lt(invitationRsvps.createdAt, before))
  }

  // Ambil limit + 1 untuk mengetahui apakah masih ada halaman berikutnya.
  const rows = await getDb()
    .select({
      id: invitationRsvps.id,
      guestName: invitationRsvps.guestName,
      message: invitationRsvps.message,
      attendance: invitationRsvps.attendance,
      guestCount: invitationRsvps.guestCount,
      createdAt: invitationRsvps.createdAt,
    })
    .from(invitationRsvps)
    .where(and(...conditions))
    .orderBy(desc(invitationRsvps.createdAt), asc(invitationRsvps.id))
    .limit(query.limit + 1)

  const hasMore = rows.length > query.limit
  const page = hasMore ? rows.slice(0, query.limit) : rows
  const summary = await getSummary(invitationId)

  return {
    items: page.map(toPublicItem),
    summary,
    nextCursor: hasMore && page.length > 0
      ? page[page.length - 1]!.createdAt.toISOString()
      : null,
  }
}

export async function createRsvp(
  invitationId: string,
  input: CreateRsvpBody,
  meta: { ipHash: string | null, userAgent: string | null },
): Promise<PublicRsvpItem> {
  const [created] = await getDb()
    .insert(invitationRsvps)
    .values({
      invitationId,
      guestName: input.guestName,
      message: input.message ?? '',
      attendance: input.attendance,
      // Hanya tamu yang hadir yang membawa jumlah; status lain dicatat 0 agar
      // agregat kursi tidak menghitung tamu yang belum/tidak datang.
      guestCount: input.attendance === 'hadir' ? input.guestCount : 0,
      ipHash: meta.ipHash,
      userAgent: meta.userAgent,
    })
    .returning({
      id: invitationRsvps.id,
      guestName: invitationRsvps.guestName,
      message: invitationRsvps.message,
      attendance: invitationRsvps.attendance,
      guestCount: invitationRsvps.guestCount,
      createdAt: invitationRsvps.createdAt,
    })

  if (!created) {
    throw createApiError(500, 'RSVP_CREATE_FAILED', 'Ucapan gagal disimpan. Silakan coba lagi.')
  }

  return toPublicItem(created)
}

/** Moderasi admin: daftar ucapan satu undangan, termasuk yang disembunyikan. */
export async function listAdminRsvps(
  invitationId: string,
  query: ListRsvpQuery,
): Promise<AdminRsvpListResult> {
  const rows = await getDb()
    .select({
      id: invitationRsvps.id,
      guestName: invitationRsvps.guestName,
      message: invitationRsvps.message,
      attendance: invitationRsvps.attendance,
      guestCount: invitationRsvps.guestCount,
      isVisible: invitationRsvps.isVisible,
      createdAt: invitationRsvps.createdAt,
      invitationSlug: invitations.slug,
      invitationTitle: invitations.title,
    })
    .from(invitationRsvps)
    .innerJoin(invitations, eq(invitationRsvps.invitationId, invitations.id))
    .where(and(
      eq(invitationRsvps.invitationId, invitationId),
      isNull(invitationRsvps.deletedAt),
    ))
    .orderBy(desc(invitationRsvps.createdAt), asc(invitationRsvps.id))
    .limit(query.limit)

  const summary = await getSummary(invitationId)
  const [hiddenRow] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(invitationRsvps)
    .where(and(
      eq(invitationRsvps.invitationId, invitationId),
      isNull(invitationRsvps.deletedAt),
      eq(invitationRsvps.isVisible, false),
    ))

  return {
    items: rows.map(row => ({
      id: row.id,
      guestName: row.guestName,
      message: row.message,
      attendance: row.attendance,
      guestCount: row.guestCount,
      createdAt: row.createdAt.toISOString(),
      isVisible: row.isVisible,
      invitation: {
        id: invitationId,
        slug: row.invitationSlug,
        title: row.invitationTitle,
      },
    })),
    summary,
    hidden: Number(hiddenRow?.total ?? 0),
  }
}

/**
 * Daftar moderasi lintas undangan: satu meja kerja untuk semua ucapan tamu.
 * Ringkasan dihitung dari seluruh baris yang belum dihapus (bukan hanya
 * halaman yang sedang tampil) supaya angka di kepala halaman tidak berubah
 * saat admin berpindah filter.
 */
export async function listAdminRsvpFeed(
  query: AdminRsvpGlobalQuery,
  actor: ActorScope,
): Promise<AdminRsvpGlobalResult> {
  const conditions = [isNull(invitationRsvps.deletedAt)]
  const ownership = ownedByActor(actor)

  if (ownership) {
    conditions.push(ownership)
  }

  if (query.invitationId) {
    conditions.push(eq(invitationRsvps.invitationId, query.invitationId))
  }

  if (query.visibility === 'visible') {
    conditions.push(eq(invitationRsvps.isVisible, true))
  }
  else if (query.visibility === 'hidden') {
    conditions.push(eq(invitationRsvps.isVisible, false))
  }

  const search = query.q?.trim()

  if (search) {
    const pattern = `%${search.replace(/[%_\\]/g, char => `\\${char}`)}%`
    conditions.push(sql`(
      ${invitationRsvps.guestName} ilike ${pattern}
      or ${invitationRsvps.message} ilike ${pattern}
      or ${invitations.title} ilike ${pattern}
    )`)
  }

  const where = and(...conditions)

  const rows = await getDb()
    .select({
      id: invitationRsvps.id,
      guestName: invitationRsvps.guestName,
      message: invitationRsvps.message,
      attendance: invitationRsvps.attendance,
      guestCount: invitationRsvps.guestCount,
      isVisible: invitationRsvps.isVisible,
      createdAt: invitationRsvps.createdAt,
      invitationId: invitations.id,
      invitationSlug: invitations.slug,
      invitationTitle: invitations.title,
    })
    .from(invitationRsvps)
    .innerJoin(invitations, eq(invitationRsvps.invitationId, invitations.id))
    .where(where)
    .orderBy(desc(invitationRsvps.createdAt), asc(invitationRsvps.id))
    .limit(query.limit)

  // Agregat mengabaikan filter visibilitas agar angka total/hadir/tidak hadir
  // tetap menjadi konteks yang utuh.
  const totalsConditions = [isNull(invitationRsvps.deletedAt)]

  if (ownership) {
    totalsConditions.push(ownership)
  }

  if (query.invitationId) {
    totalsConditions.push(eq(invitationRsvps.invitationId, query.invitationId))
  }

  const [totalsRow] = await getDb()
    .select({
      total: sql<number>`count(*)::int`,
      visible: sql<number>`count(*) filter (where ${invitationRsvps.isVisible})::int`,
      hidden: sql<number>`count(*) filter (where not ${invitationRsvps.isVisible})::int`,
      hadir: sql<number>`count(*) filter (where ${invitationRsvps.attendance} = 'hadir' and ${invitationRsvps.isVisible})::int`,
      tidakHadir: sql<number>`count(*) filter (where ${invitationRsvps.attendance} = 'tidak_hadir' and ${invitationRsvps.isVisible})::int`,
      ragu: sql<number>`count(*) filter (where ${invitationRsvps.attendance} = 'ragu' and ${invitationRsvps.isVisible})::int`,
    })
    .from(invitationRsvps)
    .innerJoin(invitations, eq(invitationRsvps.invitationId, invitations.id))
    .where(and(...totalsConditions))

  return {
    items: rows.map(row => ({
      id: row.id,
      guestName: row.guestName,
      message: row.message,
      attendance: row.attendance,
      guestCount: row.guestCount,
      createdAt: row.createdAt.toISOString(),
      isVisible: row.isVisible,
      invitation: {
        id: row.invitationId,
        slug: row.invitationSlug,
        title: row.invitationTitle,
      },
    })),
    totals: {
      total: Number(totalsRow?.total ?? 0),
      visible: Number(totalsRow?.visible ?? 0),
      hidden: Number(totalsRow?.hidden ?? 0),
      hadir: Number(totalsRow?.hadir ?? 0),
      tidakHadir: Number(totalsRow?.tidakHadir ?? 0),
      ragu: Number(totalsRow?.ragu ?? 0),
    },
  }
}

/** Membatasi moderasi `admin` pada ucapan di undangan miliknya. */
function rsvpOwnedByActor(actor: ActorScope) {
  const ownership = ownedByActor(actor)

  return ownership
    ? inArray(
        invitationRsvps.invitationId,
        getDb().select({ id: invitations.id }).from(invitations).where(ownership),
      )
    : undefined
}

export async function setRsvpVisibility(id: string, isVisible: boolean, actor: ActorScope): Promise<void> {
  const [updated] = await getDb()
    .update(invitationRsvps)
    .set({ isVisible })
    .where(and(eq(invitationRsvps.id, id), isNull(invitationRsvps.deletedAt), rsvpOwnedByActor(actor)))
    .returning({ id: invitationRsvps.id })

  if (!updated) {
    throw createApiError(404, 'RSVP_NOT_FOUND', 'Ucapan tidak ditemukan.')
  }
}

export async function deleteRsvp(id: string, actor: ActorScope): Promise<void> {
  const [deleted] = await getDb()
    .update(invitationRsvps)
    .set({ deletedAt: new Date(), isVisible: false })
    .where(and(eq(invitationRsvps.id, id), isNull(invitationRsvps.deletedAt), rsvpOwnedByActor(actor)))
    .returning({ id: invitationRsvps.id })

  if (!deleted) {
    throw createApiError(404, 'RSVP_NOT_FOUND', 'Ucapan tidak ditemukan.')
  }
}
