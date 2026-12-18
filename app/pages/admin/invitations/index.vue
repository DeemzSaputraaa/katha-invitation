<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Buat, edit, pratinjau, dan publikasikan undangan. Setiap undangan memiliki data dan URL yang terisolasi.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/admin/invitations/new" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Buat Undangan
        </NuxtLink>
      </div>
    </div>

    <form class="mb-5 flex flex-col gap-2 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm sm:flex-row sm:items-center" @submit.prevent="load">
      <div class="relative flex-1">
        <svg viewBox="0 0 24 24" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input v-model="search" type="search" class="w-full rounded-xl border border-stone-200 bg-stone-50/60 py-2.5 pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-brand focus:bg-white" placeholder="Cari judul atau slug undangan…">
      </div>
      <select v-model="statusFilter" class="rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-2.5 text-sm font-medium text-stone-600 outline-none focus:border-brand">
        <option value="">Semua status</option>
        <option value="draft">Draft</option>
        <option value="published">Publik</option>
        <option value="archived">Arsip</option>
        <option value="expired">Kedaluwarsa</option>
      </select>
      <button type="submit" class="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-stone-700" :disabled="loading">
        {{ loading ? 'Memuat…' : 'Terapkan' }}
      </button>
    </form>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <h3 class="font-serif text-lg font-semibold text-ink">Daftar Undangan</h3>
        <span class="text-xs text-stone-400">{{ total }} data</span>
      </div>

      <div v-if="loading" class="space-y-2 p-4">
        <div v-for="i in 6" :key="i" class="h-16 animate-pulse rounded-xl bg-stone-100" />
      </div>

      <div v-else-if="items.length === 0" class="px-6 py-16 text-center">
        <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-brand">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4h8M8 12h8M8 16h5" /></svg>
        </span>
        <h3 class="mt-4 font-serif text-xl font-semibold text-ink">Tidak ada undangan</h3>
        <p class="mt-1 text-sm text-stone-500">Ubah filter atau buat undangan baru dari template aktif.</p>
        <NuxtLink to="/admin/invitations/new" class="mt-5 inline-flex rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white">Buat Undangan</NuxtLink>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr class="border-b border-stone-100 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
              <th class="px-5 py-3">Undangan</th>
              <th class="px-5 py-3">Template</th>
              <th class="px-5 py-3">Status</th>
              <th class="px-5 py-3">Acara</th>
              <th class="px-5 py-3">Kedaluwarsa</th>
              <th class="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id" class="border-b border-stone-50 last:border-0 hover:bg-stone-50/60">
              <td class="px-5 py-4">
                <NuxtLink :to="`/admin/invitations/${item.id}`" class="font-semibold text-ink transition hover:text-brand">{{ item.title }}</NuxtLink>
                <p class="mt-0.5 text-[11px] text-stone-400">/{{ item.slug }}</p>
              </td>
              <td class="px-5 py-4">
                <p class="text-xs font-medium text-stone-600">{{ item.template.name }}</p>
                <p class="text-[10px] text-stone-400">{{ item.template.component }}</p>
              </td>
              <td class="px-5 py-4">
                <span class="inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="invitationStatusClass(item.status)">
                  {{ invitationStatusLabel(item.status) }}
                </span>
              </td>
              <td class="px-5 py-4 text-xs text-stone-500">{{ formatAdminDate(item.eventDate) }}</td>
              <td class="px-5 py-4 text-xs" :class="expiryClass(item.expiresAt)">
                {{ item.expiresAt ? formatAdminDate(item.expiresAt) : 'Tidak ada' }}
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center justify-end gap-1">
                  <a v-if="item.status === 'published'" :href="`/${item.slug}`" target="_blank" rel="noopener noreferrer" class="rounded-full p-2 text-stone-400 transition hover:bg-emerald-50 hover:text-emerald-600" title="Buka undangan publik" aria-label="Buka undangan publik">
                    <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" /></svg>
                  </a>
                  <NuxtLink :to="`/admin/invitations/${item.id}`" class="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700" title="Edit" aria-label="Edit undangan">
                    <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" /></svg>
                  </NuxtLink>
                  <button type="button" class="rounded-full p-2 text-stone-400 transition hover:bg-rose-50 hover:text-rose-500" title="Hapus" aria-label="Hapus undangan" @click="askDelete(item)">
                    <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v5M14 11v5" /></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AdminConfirmDialog
      :open="Boolean(deletingItem)"
      title="Hapus undangan?"
      :message="deletingItem ? `Undangan “${deletingItem.title}” akan diarsipkan dan dihapus dari daftar aktif. Tindakan ini tidak menghapus data undangan.` : ''"
      confirm-label="Hapus Undangan"
      danger
      :loading="deleting"
      @close="deletingItem = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminInvitationListItem } from '~/types/admin'
import {
  formatAdminDate,
  invitationStatusClass,
  invitationStatusLabel,
} from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const items = ref<AdminInvitationListItem[]>([])
const total = ref(0)
const loading = ref(true)
const errorMessage = ref('')
const search = ref('')
const statusFilter = ref('')
const deletingItem = ref<AdminInvitationListItem | null>(null)
const deleting = ref(false)

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  const params = new URLSearchParams()

  if (search.value.trim()) params.set('q', search.value.trim())
  if (statusFilter.value) params.set('status', statusFilter.value)

  try {
    const response = await adminFetch<{ ok: true, data: { items: AdminInvitationListItem[], total: number } }>(
      `/api/v1/admin/invitations${params.toString() ? `?${params.toString()}` : ''}`,
    )
    items.value = response.data.items
    total.value = response.data.total
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat undangan.')
  }
  finally {
    loading.value = false
  }
}

function expiryClass(value: string | null): string {
  if (!value) return 'text-stone-400'
  const days = (new Date(value).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  if (days < 0) return 'font-semibold text-rose-500'
  if (days <= 30) return 'font-semibold text-amber-600'
  return 'text-stone-500'
}

function askDelete(item: AdminInvitationListItem): void {
  deletingItem.value = item
}

async function confirmDelete(): Promise<void> {
  if (!deletingItem.value) return
  deleting.value = true

  try {
    await adminFetch(`/api/v1/admin/invitations/${deletingItem.value.id}`, { method: 'DELETE' })
    toast.success('Undangan berhasil dihapus.')
    deletingItem.value = null
    await load()
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal menghapus undangan.'))
  }
  finally {
    deleting.value = false
  }
}

onMounted(load)

useHead({ title: 'Manajemen Undangan' })
</script>
