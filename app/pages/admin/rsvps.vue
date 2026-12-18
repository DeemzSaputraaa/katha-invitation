<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Semua ucapan dan konfirmasi kehadiran yang dikirim tamu dari halaman undangan.
        Sembunyikan ucapan yang tidak pantas tanpa menghapus datanya.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/admin/invitations" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50">
          Lihat Undangan
        </NuxtLink>
      </div>
    </div>

    <!-- Rekap: satu pita bergaris rambut, bukan empat kartu terpisah, supaya
         angka hadir dan tidak hadir terbaca sebagai satu perbandingan. -->
    <div class="mb-5 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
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
          <dd class="mt-2 flex items-baseline gap-1.5">
            <span
              class="admin-figure font-serif text-[26px] font-semibold leading-none"
              :class="stat.valueClass"
            >{{ loading ? '—' : stat.value }}</span>
            <span v-if="stat.hint" class="text-[11px] text-stone-400">{{ stat.hint }}</span>
          </dd>
        </div>
      </dl>
    </div>

    <form class="mb-5 flex flex-col gap-2 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm lg:flex-row lg:items-center" @submit.prevent="load">
      <div class="relative flex-1">
        <svg viewBox="0 0 24 24" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          v-model="search"
          type="search"
          class="w-full rounded-xl border border-stone-200 bg-stone-50/60 py-2.5 pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-brand focus:bg-white"
          placeholder="Cari nama tamu, ucapan, atau undangan…"
        >
      </div>
      <select v-model="invitationFilter" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand lg:max-w-[240px]">
        <option value="">Semua undangan</option>
        <option v-for="inv in invitationOptions" :key="inv.id" :value="inv.id">
          {{ inv.title }}
        </option>
      </select>
      <select v-model="visibilityFilter" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
        <option value="all">Semua ucapan</option>
        <option value="visible">Tampil</option>
        <option value="hidden">Disembunyikan</option>
      </select>
      <button type="submit" class="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-stone-700 disabled:opacity-60" :disabled="loading">
        {{ loading ? 'Memuat…' : 'Terapkan' }}
      </button>
    </form>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <h3 class="font-serif text-lg font-semibold text-ink">Buku Tamu</h3>
        <span class="text-xs text-stone-400">{{ items.length }} dari {{ totals.total }} ucapan</span>
      </div>

      <div v-if="loading" class="space-y-2 p-4">
        <div v-for="i in 5" :key="i" class="h-20 animate-pulse rounded-xl bg-stone-100" />
      </div>

      <div v-else-if="items.length === 0" class="px-6 py-16 text-center">
        <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-brand">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 20l1.8-5.1A7.5 7.5 0 1 1 20 11.5ZM8.5 10.5h7M8.5 13.5h4" />
          </svg>
        </span>
        <h3 class="mt-4 font-serif text-xl font-semibold text-ink">
          {{ hasFilters ? 'Tidak ada ucapan yang cocok' : 'Belum ada ucapan' }}
        </h3>
        <p class="mt-1 text-sm text-stone-500">
          {{ hasFilters ? 'Ubah kata kunci atau filter untuk melihat ucapan lain.' : 'Ucapan tamu akan muncul di sini setelah undangan dipublikasikan dan dibagikan.' }}
        </p>
        <button v-if="hasFilters" type="button" class="mt-5 inline-flex rounded-full border border-stone-200 px-4 py-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-50" @click="resetFilters">
          Reset filter
        </button>
      </div>

      <ul v-else class="divide-y divide-stone-100">
        <li
          v-for="item in items"
          :key="item.id"
          class="flex gap-3 px-5 py-4 transition-colors"
          :class="item.isVisible ? 'hover:bg-stone-50/70' : 'bg-stone-50/80'"
        >
          <span
            class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-sm font-semibold uppercase"
            :class="item.isVisible ? 'bg-ink text-white' : 'bg-stone-200 text-stone-500'"
            aria-hidden="true"
          >{{ initialOf(item.guestName) }}</span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <p class="text-sm font-bold" :class="item.isVisible ? 'text-ink' : 'text-stone-500'">
                {{ item.guestName }}
              </p>
              <span class="inline-flex items-center gap-1 text-[11px] font-bold" :class="item.attendance === 'hadir' ? 'text-emerald-600' : 'text-rose-500'">
                <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path v-if="item.attendance === 'hadir'" d="m5 13 4.5 4.5L19 7" />
                  <path v-else d="M6 6l12 12M18 6 6 18" />
                </svg>
                {{ RSVP_ATTENDANCE_LABEL[item.attendance] }}
              </span>
              <span
                v-if="!item.isVisible"
                class="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-600"
              >Disembunyikan</span>
            </div>

            <p
              v-if="item.message"
              class="mt-1 max-w-3xl text-[13px] leading-relaxed"
              :class="item.isVisible ? 'text-stone-600' : 'text-stone-400'"
            >{{ item.message }}</p>
            <p v-else class="mt-1 text-[13px] italic text-stone-400">Hanya konfirmasi kehadiran, tanpa pesan.</p>

            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400">
              <NuxtLink
                :to="`/admin/invitations/${item.invitation.id}`"
                class="inline-flex items-center gap-1 font-medium text-stone-500 transition hover:text-brand"
              >
                <svg viewBox="0 0 24 24" class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4h8M8 12h8M8 16h5" />
                </svg>
                {{ item.invitation.title }}
              </NuxtLink>
              <span aria-hidden="true">·</span>
              <span :title="formatAdminDate(item.createdAt, true)">{{ formatRsvpRelativeTime(item.createdAt) }}</span>
            </div>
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
      :message="deletingItem ? `Ucapan dari “${deletingItem.guestName}” akan dihapus dari undangan dan tidak lagi dihitung pada rekap kehadiran. Tindakan ini tidak dapat dibatalkan.` : ''"
      confirm-label="Hapus Ucapan"
      danger
      :loading="deleting"
      @close="deletingItem = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminInvitationListItem } from '~/types/admin'
import type { AdminRsvpFeedPayload, AdminRsvpItem } from '~/types/rsvp'
import { RSVP_ATTENDANCE_LABEL, formatRsvpRelativeTime } from '~/types/rsvp'
import { formatAdminDate } from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const items = ref<AdminRsvpItem[]>([])
const totals = ref<AdminRsvpFeedPayload['totals']>({
  total: 0, visible: 0, hidden: 0, hadir: 0, tidakHadir: 0, ragu: 0,
})
const invitationOptions = ref<AdminInvitationListItem[]>([])
const loading = ref(true)
const errorMessage = ref('')
const search = ref('')
const visibilityFilter = ref<'all' | 'visible' | 'hidden'>('all')
const invitationFilter = ref('')
const busyId = ref<string | null>(null)
const deletingItem = ref<AdminRsvpItem | null>(null)
const deleting = ref(false)

const hasFilters = computed(
  () => Boolean(search.value.trim()) || visibilityFilter.value !== 'all' || Boolean(invitationFilter.value),
)

const stats = computed(() => [
  { label: 'Total ucapan', value: totals.value.total, valueClass: 'text-ink', tone: '', hint: '' },
  { label: 'Hadir', value: totals.value.hadir, valueClass: 'text-emerald-700', tone: 'bg-emerald-500', hint: '' },
  { label: 'Tidak hadir', value: totals.value.tidakHadir, valueClass: 'text-rose-600', tone: 'bg-rose-400', hint: '' },
  { label: 'Disembunyikan', value: totals.value.hidden, valueClass: 'text-stone-400', tone: '', hint: '' },
])

function initialOf(name: string): string {
  return (name.trim().charAt(0) || '?').toUpperCase()
}

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  const params = new URLSearchParams()

  if (search.value.trim()) params.set('q', search.value.trim())
  if (visibilityFilter.value !== 'all') params.set('visibility', visibilityFilter.value)
  if (invitationFilter.value) params.set('invitationId', invitationFilter.value)

  try {
    const response = await adminFetch<{ ok: true, data: AdminRsvpFeedPayload }>(
      `/api/v1/admin/rsvps${params.toString() ? `?${params.toString()}` : ''}`,
    )
    items.value = response.data.items
    totals.value = response.data.totals
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat ucapan tamu.')
  }
  finally {
    loading.value = false
  }
}

async function loadInvitationOptions(): Promise<void> {
  try {
    const response = await adminFetch<{ ok: true, data: { items: AdminInvitationListItem[] } }>(
      '/api/v1/admin/invitations',
    )
    invitationOptions.value = response.data.items
  }
  catch {
    // Filter undangan bersifat opsional; kegagalan di sini tidak menghalangi
    // meja moderasi utama untuk tetap tampil.
  }
}

function resetFilters(): void {
  search.value = ''
  visibilityFilter.value = 'all'
  invitationFilter.value = ''
  void load()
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

onMounted(() => {
  void load()
  void loadInvitationOptions()
})

useHead({ title: 'Ucapan Tamu' })
</script>
