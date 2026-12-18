import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { mockEvent } from 'h3'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import loginHandler from '../../server/api/v1/auth/login.post'
import logoutHandler from '../../server/api/v1/auth/logout.post'
import auditLogsHandler from '../../server/api/v1/admin/audit-logs/index.get'
import authMiddleware from '../../server/middleware/10.auth'
import type {
  AdminAuditLogItem,
  AdminAuditLogPagination,
  AdminAuditLogRecord,
  UserRecord,
} from '../../server/database/schema'
import { adminAuditLogs, sessions, templates, users } from '../../server/database/schema'
import { loginUser } from '../../server/services/auth/auth-service'
import { createSession } from '../../server/services/auth/session-service'
import { writeAuditLog } from '../../server/services/admin/audit-service'
import { createInvitation } from '../../server/services/admin/invitation-service'
import type { AuthenticatedActor } from '../../server/utils/auth-context'
import { getAuthCookieNames } from '../../server/utils/auth/cookies'
import { hashPassword } from '../../server/utils/auth/password'
import { getDb } from '../../server/utils/db'
import {
  closeTestDatabase,
  getTestSql,
  setupTestDatabase,
} from './helpers/database'

const ORIGIN = 'http://localhost'
const PASSWORD = 'StrongPassword123!'

interface AuditListResponse {
  ok: true
  data: {
    items: AdminAuditLogItem[]
    pagination: AdminAuditLogPagination
  }
}

let emailCounter = 0

function nextEmail(prefix: string): string {
  emailCounter += 1
  return `${prefix}-${emailCounter}@katha.test`
}

async function resetTables(): Promise<void> {
  const sql = getTestSql()
  await sql`truncate table admin_audit_logs, media_assets, invitations, templates, sessions, auth_rate_limits, users restart identity cascade`
}

async function createUser(
  role: UserRecord['role'],
  options: { name?: string, email?: string, isActive?: boolean } = {},
): Promise<UserRecord> {
  const [user] = await getDb().insert(users).values({
    name: options.name ?? `Staff ${role}`,
    email: options.email ?? nextEmail(role),
    passwordHash: await hashPassword(PASSWORD),
    role,
    isActive: options.isActive ?? true,
    emailVerifiedAt: new Date(),
  }).returning()

  if (!user) {
    throw new Error('Gagal membuat user test.')
  }

  return user
}

function actorFor(user: UserRecord): AuthenticatedActor {
  return {
    userId: user.id,
    sessionId: 'test-session',
    role: user.role,
    email: user.email,
    name: user.name,
    emailVerified: true,
  }
}

function createGetEvent(query = '', actor?: AuthenticatedActor) {
  const suffix = query ? `?${query}` : ''
  const event = mockEvent(`${ORIGIN}/api/v1/admin/audit-logs${suffix}`, {
    method: 'GET',
    headers: { origin: ORIGIN },
  })

  if (actor) {
    event.context.actor = actor
  }

  return event
}

function createJsonEvent(path: string, body: unknown) {
  return mockEvent(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: ORIGIN,
    },
    body: JSON.stringify(body),
  })
}

async function insertAudit(
  overrides: Partial<AdminAuditLogRecord> = {},
): Promise<AdminAuditLogRecord> {
  const [row] = await getDb().insert(adminAuditLogs).values({
    action: 'auth.logout',
    targetType: 'user',
    metadata: {},
    ...overrides,
  }).returning()

  if (!row) {
    throw new Error('Gagal membuat audit test.')
  }

  return row
}

beforeAll(async () => {
  await setupTestDatabase()
})

beforeEach(async () => {
  await resetTables()
})

afterAll(async () => {
  await closeTestDatabase()
})

describe('GET /api/v1/admin/audit-logs — proteksi akses', () => {
  it('mengembalikan 401 tanpa session', async () => {
    await expect(auditLogsHandler(createGetEvent())).rejects.toMatchObject({
      statusCode: 401,
    })
  })

  it('mengembalikan 403 untuk admin biasa', async () => {
    const admin = await createUser('admin')

    await expect(auditLogsHandler(createGetEvent('', actorFor(admin)))).rejects.toMatchObject({
      statusCode: 403,
      data: { error: { code: 'FORBIDDEN' } },
    })
  })

  it('mengizinkan super_admin membaca audit log', async () => {
    const superAdmin = await createUser('super_admin')
    await insertAudit({ action: 'invitation.publish', targetType: 'invitation', targetId: 'inv-1' })

    const response = await auditLogsHandler(
      createGetEvent('', actorFor(superAdmin)),
    ) as AuditListResponse

    expect(response.ok).toBe(true)
    expect(response.data.items).toHaveLength(1)
    expect(response.data.items[0]?.action).toBe('invitation.publish')
    expect(response.data.pagination.total).toBe(1)
  })
})

describe('GET /api/v1/admin/audit-logs — pagination & filter', () => {
  it('mengurutkan terbaru lebih dahulu dan memaginasi di server', async () => {
    const superAdmin = await createUser('super_admin')
    const base = Date.parse('2026-01-01T00:00:00.000Z')

    for (let index = 0; index < 25; index += 1) {
      await insertAudit({
        action: 'auth.logout',
        targetType: 'user',
        targetId: `user-${index}`,
        createdAt: new Date(base + index * 60_000),
      })
    }

    const firstPage = await auditLogsHandler(
      createGetEvent('page=1&pageSize=10', actorFor(superAdmin)),
    ) as AuditListResponse

    expect(firstPage.data.items).toHaveLength(10)
    expect(firstPage.data.pagination).toMatchObject({
      page: 1,
      pageSize: 10,
      total: 25,
      totalPages: 3,
    })
    expect(firstPage.data.items[0]?.targetId).toBe('user-24')
    expect(firstPage.data.items[9]?.targetId).toBe('user-15')

    const lastPage = await auditLogsHandler(
      createGetEvent('page=3&pageSize=10', actorFor(superAdmin)),
    ) as AuditListResponse

    expect(lastPage.data.items).toHaveLength(5)
    expect(lastPage.data.items[0]?.targetId).toBe('user-4')
    expect(lastPage.data.items[4]?.targetId).toBe('user-0')
  })

  it('memfilter berdasarkan actor, action, target type, dan rentang tanggal', async () => {
    const superAdmin = await createUser('super_admin')
    const sinta = await createUser('admin', { name: 'Sinta Audit', email: 'sinta-audit@katha.test' })
    const budi = await createUser('admin', { name: 'Budi Audit', email: 'budi-audit@katha.test' })

    await insertAudit({
      actorUserId: sinta.id,
      actorRole: 'admin',
      action: 'invitation.create',
      targetType: 'invitation',
      createdAt: new Date('2026-02-01T00:00:00.000Z'),
    })
    await insertAudit({
      actorUserId: budi.id,
      actorRole: 'admin',
      action: 'invitation.publish',
      targetType: 'invitation',
      createdAt: new Date('2026-06-01T00:00:00.000Z'),
    })
    await insertAudit({
      actorUserId: sinta.id,
      actorRole: 'admin',
      action: 'auth.logout',
      targetType: 'user',
      createdAt: new Date('2027-01-01T00:00:00.000Z'),
    })

    const byActor = await auditLogsHandler(
      createGetEvent('actor=Sinta', actorFor(superAdmin)),
    ) as AuditListResponse
    expect(byActor.data.items).toHaveLength(2)
    expect(byActor.data.items.every(item => item.actor.email === 'sinta-audit@katha.test')).toBe(true)

    const byAction = await auditLogsHandler(
      createGetEvent('action=invitation.publish', actorFor(superAdmin)),
    ) as AuditListResponse
    expect(byAction.data.items).toHaveLength(1)
    expect(byAction.data.items[0]?.actor.email).toBe('budi-audit@katha.test')

    const byTarget = await auditLogsHandler(
      createGetEvent('targetType=user', actorFor(superAdmin)),
    ) as AuditListResponse
    expect(byTarget.data.items).toHaveLength(1)
    expect(byTarget.data.items[0]?.action).toBe('auth.logout')

    const from = encodeURIComponent('2026-05-01T00:00:00.000Z')
    const to = encodeURIComponent('2026-07-01T00:00:00.000Z')
    const byDate = await auditLogsHandler(
      createGetEvent(`from=${from}&to=${to}`, actorFor(superAdmin)),
    ) as AuditListResponse
    expect(byDate.data.items).toHaveLength(1)
    expect(byDate.data.items[0]?.action).toBe('invitation.publish')
  })

  it('menolak query parameter yang tidak valid', async () => {
    const superAdmin = await createUser('super_admin')

    await expect(
      auditLogsHandler(createGetEvent('page=0', actorFor(superAdmin))),
    ).rejects.toMatchObject({
      statusCode: 400,
      data: { error: { code: 'VALIDATION_ERROR' } },
    })

    await expect(
      auditLogsHandler(createGetEvent('action=tidak_ada', actorFor(superAdmin))),
    ).rejects.toMatchObject({
      statusCode: 400,
      data: { error: { code: 'VALIDATION_ERROR' } },
    })

    await expect(
      auditLogsHandler(createGetEvent('sort=created_at', actorFor(superAdmin))),
    ).rejects.toMatchObject({
      statusCode: 400,
      data: { error: { code: 'VALIDATION_ERROR' } },
    })
  })
})

describe('pencatatan aktivitas sensitif', () => {
  it('mencatat login staff berhasil tanpa menyimpan password/token', async () => {
    const admin = await createUser('admin', { email: 'login-success@katha.test' })

    const event = createJsonEvent('/api/v1/auth/login', {
      email: admin.email,
      password: PASSWORD,
    })

    const response = await loginHandler(event) as {
      ok: boolean
      data: { user: Record<string, unknown> }
    }

    expect(response.ok).toBe(true)
    expect(JSON.stringify(response)).not.toContain(PASSWORD)
    expect(response.data.user).not.toHaveProperty('passwordHash')

    const rows = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'auth.login_success'))

    expect(rows).toHaveLength(1)
    expect(rows[0]?.actorUserId).toBe(admin.id)
    expect(rows[0]?.actorRole).toBe('admin')
    expect(rows[0]?.metadata).toEqual({ method: 'password' })
    // Hanya nama metode autentikasi; tidak ada nilai kredensial/token/session.
    expect(Object.keys(rows[0]?.metadata ?? {})).toEqual(['method'])
  })

  it('mencatat login staff gagal dengan alasan aman', async () => {
    const admin = await createUser('admin', { email: 'login-failed@katha.test' })

    const event = createJsonEvent('/api/v1/auth/login', {
      email: admin.email,
      password: 'WrongPassword123!',
    })

    await expect(loginHandler(event)).rejects.toMatchObject({
      statusCode: 401,
      data: { error: { code: 'INVALID_CREDENTIALS' } },
    })

    const rows = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'auth.login_failed'))

    expect(rows).toHaveLength(1)
    expect(rows[0]?.metadata).toEqual({ reason: 'invalid_credentials' })
    expect(JSON.stringify(rows[0]?.metadata)).not.toMatch(/wrongpassword/i)
  })

  it('mencatat login super_admin dengan role yang benar', async () => {
    const superAdmin = await createUser('super_admin', { email: 'super-login@katha.test' })

    const response = await loginHandler(createJsonEvent('/api/v1/auth/login', {
      email: superAdmin.email,
      password: PASSWORD,
    })) as { ok: boolean }

    expect(response.ok).toBe(true)

    const rows = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'auth.login_success'))

    expect(rows).toHaveLength(1)
    expect(rows[0]?.actorRole).toBe('super_admin')
    expect(rows[0]?.actorUserId).toBe(superAdmin.id)
  })

  it('mencatat logout staff secara atomik', async () => {
    const admin = await createUser('admin', { email: 'logout-staff@katha.test' })
    const created = await createSession(admin.id, {
      ipAddress: '127.0.0.1',
      userAgent: 'vitest',
    })
    const cookieNames = getAuthCookieNames()

    const event = mockEvent(`${ORIGIN}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        cookie: `${cookieNames.session}=${created.token}; ${cookieNames.csrf}=${created.csrfToken}`,
        'x-csrf-token': created.csrfToken,
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    })

    await authMiddleware(event)
    const body = await logoutHandler(event) as { ok: boolean }
    expect(body.ok).toBe(true)

    const rows = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'auth.logout'))

    expect(rows).toHaveLength(1)
    expect(rows[0]?.actorUserId).toBe(admin.id)
    expect(rows[0]?.actorRole).toBe('admin')
    expect(rows[0]?.metadata).toEqual({ scope: 'current' })

    const sessionRows = await getDb().select().from(sessions)
    expect(sessionRows).toHaveLength(1)
    expect(sessionRows[0]?.revokedAt).not.toBeNull()
  })

  it('mencatat pembuatan undangan beserta target yang aman', async () => {
    const admin = await createUser('admin')
    const [template] = await getDb().insert(templates).values({
      slug: 'audit-template',
      component: 'aurelia',
      name: 'Audit Template',
      category: 'Elegant',
      description: 'Template audit.',
      price: 99000,
      previewImage: '/images/templates/aurelia.svg',
      isActive: true,
      sortOrder: 1,
    }).returning()

    if (!template) {
      throw new Error('Gagal membuat template test.')
    }

    const invitation = await createInvitation({
      templateId: template.id,
      title: 'Audit & Log',
      slug: 'audit-log',
    }, admin.id, { actorUserId: admin.id, actorRole: 'admin' })

    const rows = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'invitation.create'))

    expect(rows).toHaveLength(1)
    expect(rows[0]?.targetType).toBe('invitation')
    expect(rows[0]?.targetId).toBe(invitation.id)
    expect(rows[0]?.metadata).toMatchObject({ slug: 'audit-log', title: 'Audit & Log' })
  })
})

describe('kegagalan audit saat login', () => {
  async function withFailingAuditTrigger<T>(run: () => Promise<T>): Promise<T> {
    const sql = getTestSql()

    await sql.unsafe(`
      create or replace function test_fail_audit_insert() returns trigger as $$
      begin
        raise exception 'forced audit failure';
      end;
      $$ language plpgsql
    `)
    await sql.unsafe(`
      create trigger test_fail_audit_insert
      before insert on admin_audit_logs
      for each row execute function test_fail_audit_insert()
    `)

    try {
      return await run()
    }
    finally {
      await sql.unsafe('drop trigger if exists test_fail_audit_insert on admin_audit_logs')
      await sql.unsafe('drop function if exists test_fail_audit_insert()')
    }
  }

  // Driver HTTP Neon tidak mendukung transaksi interaktif, sehingga urutan
  // operasi dipilih agar kegagalan audit tidak menghasilkan login tanpa jejak:
  // audit ditulis lebih dulu, baru session dibuat.
  it('tidak membuat session atau memperbarui last_login_at bila audit gagal ditulis', async () => {
    const admin = await createUser('admin', { email: 'atomic-login@katha.test' })

    await withFailingAuditTrigger(async () => {
      await expect(loginUser({
        email: admin.email,
        password: PASSWORD,
      }, {
        ipAddress: '127.0.0.1',
        userAgent: 'vitest',
      })).rejects.toThrow()
    })

    const sessionRows = await getDb().select().from(sessions)
    const [storedUser] = await getDb()
      .select()
      .from(users)
      .where(eq(users.id, admin.id))
      .limit(1)

    expect(sessionRows).toHaveLength(0)
    expect(storedUser?.lastLoginAt).toBeNull()
  })
})

describe('permukaan API audit log', () => {
  it('hanya menyediakan endpoint GET, tanpa create/update/delete', () => {
    const dir = join(process.cwd(), 'server', 'api', 'v1', 'admin', 'audit-logs')
    const files = readdirSync(dir).sort()

    expect(files).toEqual(['index.get.ts'])
  })
})

describe('writeAuditLog — sanitasi metadata', () => {
  it('tidak menyimpan kredensial ke database', async () => {
    const admin = await createUser('admin')

    await writeAuditLog(getDb(), {
      actorUserId: admin.id,
      actorRole: 'admin',
      action: 'platform.config_change',
      targetType: 'platform',
      targetId: 'settings',
      metadata: {
        key: 'brand.name',
        password: 'secret',
        token: 'raw-token',
        nested: { sessionId: 'session-1', safe: 'ok' },
      },
    })

    const [row] = await getDb()
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, 'platform.config_change'))
      .limit(1)

    expect(row?.metadata).toEqual({
      key: 'brand.name',
      nested: { safe: 'ok' },
    })
    expect(JSON.stringify(row?.metadata)).not.toMatch(/secret|raw-token|session-1/i)
  })
})
