<template>
  <div class="space-y-5">
    <!-- Ringkasan: satu baris angka, bukan empat kartu, supaya perbandingan
         hadir vs tidak hadir langsung terbaca. -->
    <div class="admin-card overflow-hidden">
      <div class="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <div>
          <h3 class="font-serif text-lg font-semibold text-ink">Rekap Kehadiran</h3>
          <p class="mt-0.5 text-xs text-stone-500">Dihitung dari ucapan yang tampil di undangan.</p>
        </div>
        <button
          type="button"
          class="rounded-full border border-stone-200 px-3.5 py-2 text-[11px] font-bold text-stone-600 transition hover:bg-stone-50 disabled:opacity-60"
          :disabled="loading"
          @click="load"
        >
          {{ loading ? 'Memuat…' : 'Muat ulang' }}
        </button>
      </div>

      <dl class="grid grid-cols-2 divide-stone-100 sm:grid-cols-4 sm:divide-x">
        <div
          v-for="(stat, index) in stats"
          :key="stat.label"
          class="px-5 py-4"
          :class="index < 2 ? 'border-b border-stone-100 sm:border-b-0' : ''"
        >
          <dt class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
            <i v-if="stat.tone" class="h-1.5 w-1.5 rounded-full" :class="stat.tone" aria-hidden="true" />
            {{ stat.label }}
          </dt>
          <dd class="admin-figure mt-2 font-serif text-[26px] font-semibold leading-none" :class="stat.valueClass">
            {{ loading ? '—' : stat.value }}
          </dd>
        </div>
      </dl>
    </div>

    <div v-if="errorMessage" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="admin-card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <div class="flex items-baseline gap-2">
          <h3 class="font-serif text-lg font-semibold text-ink">Ucapan Tamu</h3>
          <span v-if="!loading" class="text-xs text-stone-400">{{ items.length }} ucapan</span>
        </div>
        <div class="flex items-center gap-1 rounded-full bg-stone-100 p-1">
          <button
            v-for="option in filterOptions"
            :key="option.value"
            type="button"
            class="rounded-full px-3 py-1.5 text-[11px] font-bold transition"
            :class="filter === option.value ? 'bg-white text-ink shadow-sm' : 'text-stone-500 hover:text-stone-800'"
            @click="setFilter(option.value)"
          >
            {{ option.label }}
            <span v-if="option.value === 'hidden' && hidden > 0" class="ml-1 text-stone-400">{{ hidden }}</span>
          </button>
        </div>
      </div>

      <div v-if="loading" class="space-y-2 p-4">
        <div v-for="i in 4" :key="i" class="h-16 animate-pulse rounded-xl bg-stone-100" />
      </div>

      <div v-else-if="visibleItems.length === 0" class="px-6 py-14 text-center">
        <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-brand">
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 20l1.8-5.1A7.5 7.5 0 1 1 20 11.5ZM8.5 10.5h7M8.5 13.5h4" />
          </svg>
        </span>
        <p class="mt-3 text-sm font-semibold text-ink">
          {{ filter === 'hidden' ? 'Tidak ada ucapan tersembunyi' : 'Belum ada ucapan' }}
        </p>
        <p class="mt-1 text-xs text-stone-500">
          {{ filter === 'hidden' ? 'Semua ucapan tampil di undangan.' : 'Ucapan akan masuk setelah undangan dipublikasikan dan dibagikan ke tamu.' }}
        </p>
      </div>

      <ul v-else class="divide-y divide-stone-100">
        <li
          v-for="item in visibleItems"
          :key="item.id"
          class="flex gap-3 px-5 py-4"
          :class="item.isVisible ? '' : 'bg-stone-50/80'"
        >
          <span
            class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-sm font-semibold uppercase"
            :class="item.isVisible ? 'bg-ink text-white' : 'bg-stone-200 text-stone-500'"
            aria-hidden="true"
          >{{ initialOf(item.guestName) }}</span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <p class="text-sm font-bold" :class="item.isVisible ? 'text-ink' : 'text-stone-500'">{{ item.guestName }}</p>
              <span class="inline-flex items-center gap-1 text-[11px] font-bold" :class="item.attendance === 'hadir' ? 'text-emerald-600' : 'text-rose-500'">
                <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-if="item.attendance === 'hadir'" d="m5 13 4.5 4.5L19 7" />
                  <path v-else d="M6 6l12 12M18 6 6 18" />
                </svg>
                {{ RSVP_ATTENDANCE_LABEL[item.attendance] }}
              </span>
              <span v-if="!item.isVisible" class="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-600">
                Disembunyikan
              </span>
            </div>

            <p
              v-if="item.message"
              class="mt-1 max-w-3xl text-[13px] leading-relaxed"
              :class="item.isVisible ? 'text-stone-600' : 'text-stone-400'"
            >{{ item.message }}</p>
            <p v-else class="mt-1 text-[13px] italic text-stone-400">Hanya konfirmasi kehadiran, tanpa pesan.</p>

            <p class="mt-2 text-[11px] text-stone-400" :title="formatAdminDate(item.createdAt, true)">
              {{ formatRsvpRelativeTime(item.createdAt) }}
            </p>
          </div>

          <div class="flex shrink-0 items-start gap-1">
            <button
              type="button"
              class="rounded-full p-2 transition disabled:opacity-50"
              :class="item.isVisible ? 'text-stone-400 hover:bg-stone-100 hover:text-stone-700' : 'text-stone-400 hover:bg-emerald-50 hover:text-emerald-600'"
              :title="item.isVisible ? 'Sembunyikan dari undangan' : 'Tampilkan kembali'"
              :aria-label="item.isVisible ? `Sembunyikan ucapan ${item.guestName}` : `Tampilkan ucapan ${item.guestName}`"
              :disabled="busyId === item.id"
              @click="toggleVisibility(item)"
            >
              <svg v-if="item.isVisible" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.8 2.8M9.4 5.3A9.7 9.7 0 0 1 12 5c5 0 8.5 4.4 9.5 7a11.9 11.9 0 0 1-2.4 3.4M6.2 6.8A12.3 12.3 0 0 0 2.5 12c1 2.6 4.5 7 9.5 7 1.4 0 2.7-.3 3.8-.9" />
              </svg>
              <svg v-else viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.5 12C3.5 9.4 7 5 12 5s8.5 4.4 9.5 7c-1 2.6-4.5 7-9.5 7s-8.5-4.4-9.5-7Z" />
                <circle cx="12" cy="12" r="2.6" />
              </svg>
            </button>
            <button
              type="button"
              class="rounded-full p-2 text-stone-400 transition hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50"
              title="Hapus ucapan"
              :aria-label="`Hapus ucapan ${item.guestName}`"
              :disabled="busyId === item.id"
              @click="askDelete(item)"
            >
              <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v5M14 11v5" />
              </svg>
            </button>
          </div>
        </li>
      </ul>
    </div>

    <AdminConfirmDialog
      :open="Boolean(deletingItem)"
      title="Hapus ucapan tamu?"
      :message="deletingItem ? `Ucapan dari “${deletingItem.guestName}” akan dihapus dan tidak lagi dihitung pada rekap kehadiran. Tindakan ini tidak dapat dibatalkan.` : ''"
      confirm-label="Hapus Ucapan"
      danger
      :loading="deleting"
      @close="deletingItem = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminRsvpItem, AdminRsvpListPayload, RsvpSummary } from '~/types/rsvp'
import { RSVP_ATTENDANCE_LABEL, formatRsvpRelativeTime } from '~/types/rsvp'
import { formatAdminDate } from '~/utils/admin-format'

const props = defineProps<{
  invitationId: string
  /** Dipakai untuk memuat ulang otomatis saat tab dibuka pertama kali. */
  active?: boolean
}>()

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const items = ref<AdminRsvpItem[]>([])
const summary = ref<RsvpSummary>({ hadir: 0, tidakHadir: 0, ragu: 0, total: 0 })
const hidden = ref(0)
const loading = ref(false)
const loaded = ref(false)
const errorMessage = ref('')
const filter = ref<'all' | 'visible' | 'hidden'>('all')
const busyId = ref<string | null>(null)
const deletingItem = ref<AdminRsvpItem | null>(null)
const deleting = ref(false)

const filterOptions = [
  { value: 'all', label: 'Semua' },
  { value: 'visible', label: 'Tampil' },
  { value: 'hidden', label: 'Disembunyikan' },
] as const

const visibleItems = computed(() => {
  if (filter.value === 'visible') return items.value.filter(item => item.isVisible)
  if (filter.value === 'hidden') return items.value.filter(item => !item.isVisible)
  return items.value
})

const stats = computed(() => [
  { label: 'Tampil di undangan', value: summary.value.total, valueClass: 'text-ink', tone: '' },
  { label: 'Hadir', value: summary.value.hadir, valueClass: 'text-emerald-700', tone: 'bg-emerald-500' },
  { label: 'Tidak hadir', value: summary.value.tidakHadir, valueClass: 'text-rose-600', tone: 'bg-rose-400' },
  { label: 'Disembunyikan', value: hidden.value, valueClass: 'text-stone-400', tone: '' },
])

function initialOf(name: string): string {
  return (name.trim().charAt(0) || '?').toUpperCase()
}

function setFilter(value: 'all' | 'visible' | 'hidden'): void {
  filter.value = value
}

async function load(): Promise<void> {
  if (!props.invitationId) return

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: AdminRsvpListPayload }>(
      `/api/v1/admin/invitations/${props.invitationId}/rsvps?limit=100`,
    )
    items.value = response.data.items
    summary.value = response.data.summary
    hidden.value = response.data.hidden
    loaded.value = true
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat ucapan tamu.')
  }
  finally {
    loading.value = false
  }
}

async function toggleVisibility(item: AdminRsvpItem): Promise<void> {
  busyId.value = item.id
  const next = !item.isVisible

  try {
    await adminFetch(`/api/v1/admin/rsvps/${item.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: { isVisible: next },
    })
    toast.success(next ? 'Ucapan ditampilkan kembali.' : 'Ucapan disembunyikan dari undangan.')
    await load()
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal mengubah status ucapan.'))
  }
  finally {
    busyId.value = null
  }
}

function askDelete(item: AdminRsvpItem): void {
  deletingItem.value = item
}

async function confirmDelete(): Promise<void> {
  if (!deletingItem.value) return

  deleting.value = true

  try {
    await adminFetch(`/api/v1/admin/rsvps/${deletingItem.value.id}`, { method: 'DELETE' })
    toast.success('Ucapan berhasil dihapus.')
    deletingItem.value = null
    await load()
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal menghapus ucapan.'))
  }
  finally {
    deleting.value = false
  }
}

// Muat saat tab pertama kali dibuka, bukan saat editor dibuka, supaya tab
// "Data Mempelai" tetap ringan.
watch(
  () => props.active,
  (isActive) => {
    if (isActive && !loaded.value && !loading.value) {
      void load()
    }
  },
  { immediate: true },
)

defineExpose({ reload: load })
</script>
