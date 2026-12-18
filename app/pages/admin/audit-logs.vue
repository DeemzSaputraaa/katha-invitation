<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Jejak aktivitas sensitif staff. Hanya <strong class="font-semibold text-ink">super admin</strong> yang dapat
        melihat halaman ini. Data audit tidak dapat diubah atau dihapus melalui aplikasi.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-600 shadow-sm">
          <span class="h-2 w-2 rounded-full bg-emerald-500" />
          Retensi minimum 2 tahun
        </span>
      </div>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="mb-5 grid gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Total entri</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ pagination.total }}</p>
      </div>
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Halaman</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ pagination.page }} / {{ pagination.totalPages }}</p>
      </div>
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Per halaman</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ pagination.pageSize }}</p>
      </div>
    </div>

    <form class="mb-5 grid gap-2 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm md:grid-cols-2 xl:grid-cols-6" @submit.prevent="applyFilters">
      <div class="relative xl:col-span-2">
        <svg viewBox="0 0 24 24" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input v-model="filters.actor" type="search" class="w-full rounded-xl border border-stone-200 bg-stone-50/60 py-2.5 pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-brand focus:bg-white" placeholder="Cari nama atau email pelaku…">
      </div>
      <select v-model="filters.action" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
        <option value="">Semua aktivitas</option>
        <option v-for="option in actionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <select v-model="filters.targetType" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
        <option value="">Semua target</option>
        <option v-for="option in targetTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <input v-model="filters.from" type="date" aria-label="Dari tanggal" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
      <div class="flex gap-2">
        <input v-model="filters.to" type="date" aria-label="Sampai tanggal" class="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
        <button type="submit" class="shrink-0 rounded-xl bg-brand px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-deep">
          Terapkan
        </button>
      </div>
    </form>

    <div class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <h3 class="font-serif text-lg font-semibold text-ink">Riwayat Audit</h3>
        <button type="button" class="text-xs font-bold text-stone-500 underline transition hover:text-ink" @click="resetFilters">
          Reset filter
        </button>
      </div>

      <div v-if="loading" class="space-y-2 p-4">
        <div v-for="i in 6" :key="i" class="h-14 animate-pulse rounded-xl bg-stone-100" />
      </div>

      <div v-else-if="items.length === 0" class="px-6 py-16 text-center">
        <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-brand">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2" /></svg>
        </span>
        <h3 class="mt-4 font-serif text-xl font-semibold text-ink">Belum ada aktivitas</h3>
        <p class="mt-1 text-sm text-stone-500">Aktivitas sensitif staff akan tercatat otomatis di sini.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr class="border-b border-stone-100 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
              <th class="px-5 py-3">Waktu</th>
              <th class="px-5 py-3">Pelaku</th>
              <th class="px-5 py-3">Aktivitas</th>
              <th class="px-5 py-3">Target</th>
              <th class="px-5 py-3">Detail</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="log in items" :key="log.id">
              <tr class="border-b border-stone-50 align-top last:border-0 hover:bg-stone-50/60">
                <td class="whitespace-nowrap px-5 py-3.5 text-xs text-stone-500">{{ formatAdminDate(log.createdAt, true) }}</td>
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-2.5">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-[11px] font-bold text-leaf">{{ actorInitial(log) }}</span>
                    <div class="min-w-0">
                      <p class="truncate font-semibold text-ink">{{ actorLabel(log) }}</p>
                      <p class="text-[11px] text-stone-400">{{ roleLabel(log.actor.role) }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-3.5">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="actionClass(log.action)">
                    {{ actionLabel(log.action) }}
                  </span>
                  <p class="mt-1 font-mono text-[10px] text-stone-400">{{ log.action }}</p>
                </td>
                <td class="px-5 py-3.5 text-xs text-stone-500">
                  <p class="font-semibold text-stone-700">{{ log.targetType }}</p>
                  <p class="truncate font-mono text-[10px] text-stone-400">{{ log.targetId ?? '—' }}</p>
                </td>
                <td class="px-5 py-3.5">
                  <button type="button" class="inline-flex items-center gap-1 text-xs font-bold text-brand underline" @click="toggleExpanded(log.id)">
                    {{ expandedId === log.id ? 'Sembunyikan' : 'Lihat' }}
                  </button>
                </td>
              </tr>
              <tr v-if="expandedId === log.id" class="border-b border-stone-50 bg-stone-50/50 last:border-0">
                <td colspan="5" class="px-5 py-4">
                  <div class="grid gap-4 lg:grid-cols-3">
                    <div>
                      <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Metadata</p>
                      <dl v-if="metadataEntries(log.metadata).length > 0" class="mt-2 space-y-1">
                        <div v-for="[key, value] in metadataEntries(log.metadata)" :key="key" class="flex gap-2 text-xs">
                          <dt class="shrink-0 font-mono font-semibold text-stone-500">{{ key }}</dt>
                          <dd class="min-w-0 break-words text-stone-700">{{ value }}</dd>
                        </div>
                      </dl>
                      <p v-else class="mt-2 text-xs text-stone-400">Tidak ada metadata.</p>
                    </div>
                    <div>
                      <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Alamat IP</p>
                      <p class="mt-2 break-all font-mono text-xs text-stone-700">{{ log.ipAddress ?? '—' }}</p>
                    </div>
                    <div>
                      <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">User agent</p>
                      <p class="mt-2 break-words text-xs text-stone-700">{{ log.userAgent ?? '—' }}</p>
                    </div>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div v-if="!loading && items.length > 0" class="flex flex-col gap-3 border-t border-stone-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-stone-400">
          Menampilkan {{ rangeStart }}–{{ rangeEnd }} dari {{ pagination.total }} entri
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="pagination.page <= 1"
            @click="goToPage(pagination.page - 1)"
          >
            Sebelumnya
          </button>
          <span class="text-xs font-semibold text-stone-500">{{ pagination.page }} / {{ pagination.totalPages }}</span>
          <button
            type="button"
            class="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="pagination.page >= pagination.totalPages"
            @click="goToPage(pagination.page + 1)"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  AdminAuditAction,
  AdminAuditLogItem,
  AdminAuditLogPagination,
  AdminAuditLogResponse,
  StaffRole,
} from '~/types/admin'
import { formatAdminDate } from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: ['admin', 'super-admin'] })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()

const items = ref<AdminAuditLogItem[]>([])
const pagination = ref<AdminAuditLogPagination>({
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 1,
})
const loading = ref(true)
const errorMessage = ref('')
const expandedId = ref<string | null>(null)

const filters = reactive({
  actor: '',
  action: '',
  targetType: '',
  from: '',
  to: '',
})

const actionOptions: Array<{ value: AdminAuditAction, label: string }> = [
  { value: 'auth.login_success', label: 'Login berhasil' },
  { value: 'auth.login_failed', label: 'Login gagal' },
  { value: 'auth.logout', label: 'Logout' },
  { value: 'staff.create', label: 'Buat staff' },
  { value: 'staff.status_change', label: 'Ubah status staff' },
  { value: 'staff.role_change', label: 'Ubah role staff' },
  { value: 'staff.delete', label: 'Hapus staff' },
  { value: 'invitation.create', label: 'Buat undangan' },
  { value: 'invitation.status_change', label: 'Ubah status undangan' },
  { value: 'invitation.publish', label: 'Publikasi undangan' },
  { value: 'invitation.unpublish', label: 'Batalkan publikasi' },
  { value: 'invitation.delete', label: 'Hapus undangan' },
  { value: 'platform.config_change', label: 'Ubah konfigurasi platform' },
]

const targetTypeOptions = [
  { value: 'user', label: 'User' },
  { value: 'invitation', label: 'Undangan' },
  { value: 'template', label: 'Template' },
  { value: 'platform', label: 'Platform' },
]

const rangeStart = computed(() =>
  pagination.value.total === 0 ? 0 : (pagination.value.page - 1) * pagination.value.pageSize + 1,
)
const rangeEnd = computed(() =>
  Math.min(pagination.value.page * pagination.value.pageSize, pagination.value.total),
)

const actionLabelMap = new Map(actionOptions.map(option => [option.value, option.label]))

function actionLabel(action: AdminAuditAction): string {
  return actionLabelMap.get(action) ?? action
}

function actionClass(action: AdminAuditAction): string {
  if (action === 'auth.login_failed') {
    return 'bg-rose-50 text-rose-700 ring-rose-200'
  }

  if (action.startsWith('auth.')) {
    return 'bg-sky-50 text-sky-700 ring-sky-200'
  }

  if (action.endsWith('.delete')) {
    return 'bg-rose-50 text-rose-700 ring-rose-200'
  }

  if (action.endsWith('.publish') || action.endsWith('.create')) {
    return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  }

  return 'bg-stone-100 text-stone-600 ring-stone-200'
}

function roleLabel(role: StaffRole | null): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin'
    case 'admin':
      return 'Admin'
    default:
      return 'Tidak diketahui'
  }
}

function actorLabel(log: AdminAuditLogItem): string {
  if (log.actor.name) {
    return log.actor.name
  }

  if (log.actor.email) {
    return log.actor.email
  }

  return log.actor.userId ? 'Pengguna' : 'Akun dihapus'
}

function actorInitial(log: AdminAuditLogItem): string {
  return (actorLabel(log).trim().charAt(0) || '?').toUpperCase()
}

function metadataEntries(metadata: Record<string, unknown>): Array<[string, string]> {
  return Object.entries(metadata).map(([key, value]) => {
    if (value === null || value === undefined) {
      return [key, '—']
    }

    if (typeof value === 'object') {
      return [key, JSON.stringify(value)]
    }

    return [key, String(value)]
  })
}

function toggleExpanded(id: string): void {
  expandedId.value = expandedId.value === id ? null : id
}

function buildQuery(): string {
  const params = new URLSearchParams()
  params.set('page', String(pagination.value.page))
  params.set('pageSize', String(pagination.value.pageSize))

  if (filters.actor.trim()) params.set('actor', filters.actor.trim())
  if (filters.action) params.set('action', filters.action)
  if (filters.targetType) params.set('targetType', filters.targetType)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)

  return params.toString()
}

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: AdminAuditLogResponse }>(
      `/api/v1/admin/audit-logs?${buildQuery()}`,
    )
    items.value = response.data.items
    pagination.value = response.data.pagination
    expandedId.value = null
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat audit log.')
  }
  finally {
    loading.value = false
  }
}

function applyFilters(): void {
  pagination.value.page = 1
  load()
}

function resetFilters(): void {
  filters.actor = ''
  filters.action = ''
  filters.targetType = ''
  filters.from = ''
  filters.to = ''
  pagination.value.page = 1
  load()
}

function goToPage(page: number): void {
  if (page < 1 || page > pagination.value.totalPages) {
    return
  }

  pagination.value.page = page
  load()
}

onMounted(load)

useHead({ title: 'Audit Log' })
</script>
