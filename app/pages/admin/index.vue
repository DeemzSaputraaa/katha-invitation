<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Selamat datang di Katha Studio. Pantau undangan yang sedang dikerjakan, yang sudah tayang, dan template yang tersedia.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/admin/templates" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50">
          Kelola Template
        </NuxtLink>
        <NuxtLink to="/admin/invitations/new" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Undangan Baru
        </NuxtLink>
      </div>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <AdminStatCard label="Total Undangan" :value="data.summary.totalInvitations" :loading="loading" hint="Seluruh undangan aktif" tone="brand" icon="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4h8M8 12h8M8 16h5" />
      <AdminStatCard label="Undangan Publik" :value="data.summary.publishedInvitations" :loading="loading" hint="Sudah tayang" tone="leaf" icon="M5 12l4 4L19 6" />
      <AdminStatCard label="Dalam Pengerjaan" :value="data.summary.draftInvitations" :loading="loading" hint="Status draft" tone="amber" icon="M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      <AdminStatCard label="Total Template" :value="data.summary.totalTemplates" :loading="loading" :hint="`${data.summary.activeTemplates} template aktif`" tone="stone" icon="M4 5a1 1 0 0 1 1-1h6v16H5a1 1 0 0 1-1-1V5Zm9-1h6a1 1 0 0 1 1 1v5h-7V4Zm0 8h7v7a1 1 0 0 1-1 1h-6V12Z" />
      <AdminStatCard label="Segera Kedaluwarsa" :value="data.summary.expiringSoon" :loading="loading" hint="Dalam 30 hari ke depan" tone="rose" icon="M12 9v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </div>

    <div class="mt-7 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
      <section class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div>
            <h3 class="font-serif text-xl font-semibold text-ink">Undangan Terbaru</h3>
            <p class="mt-0.5 text-xs text-stone-400">Aktivitas terakhir pada undangan.</p>
          </div>
          <NuxtLink to="/admin/invitations" class="text-xs font-bold text-brand hover:text-brand-deep">Lihat semua</NuxtLink>
        </div>

        <div v-if="loading" class="space-y-3 p-5">
          <div v-for="i in 4" :key="i" class="h-12 animate-pulse rounded-xl bg-stone-100" />
        </div>

        <div v-else-if="data.recentInvitations.length === 0" class="px-5 py-14 text-center">
          <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cream text-brand">
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4h8M8 12h8M8 16h5" /></svg>
          </span>
          <p class="mt-3 font-serif text-lg font-semibold text-ink">Belum ada undangan</p>
          <p class="mt-1 text-xs text-stone-500">Mulai dengan membuat undangan pertama dari template yang tersedia.</p>
          <NuxtLink to="/admin/invitations/new" class="mt-4 inline-flex rounded-full bg-brand px-4 py-2 text-xs font-bold text-white">Buat Undangan</NuxtLink>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[620px] text-left text-sm">
            <thead>
              <tr class="border-b border-stone-100 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
                <th class="px-5 py-3">Undangan</th>
                <th class="px-5 py-3">Template</th>
                <th class="px-5 py-3">Status</th>
                <th class="px-5 py-3">Diperbarui</th>
                <th class="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in data.recentInvitations" :key="item.id" class="border-b border-stone-50 last:border-0 hover:bg-stone-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-semibold text-ink">{{ item.title }}</p>
                  <p class="mt-0.5 text-[11px] text-stone-400">/{{ item.slug }} · {{ item.coupleName }}</p>
                </td>
                <td class="px-5 py-3.5 text-xs text-stone-500">{{ item.templateName }}</td>
                <td class="px-5 py-3.5">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="invitationStatusClass(item.status)">
                    {{ invitationStatusLabel(item.status) }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-xs text-stone-400">{{ formatAdminDate(item.updatedAt, true) }}</td>
                <td class="px-5 py-3.5 text-right">
                  <NuxtLink :to="`/admin/invitations/${item.id}`" class="text-xs font-bold text-brand hover:text-brand-deep">Edit</NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <aside class="space-y-4">
        <div class="rounded-2xl border border-stone-200/80 bg-leaf-deep p-5 text-white shadow-sm">
          <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Ucapan Tamu</p>
          <p class="mt-3 font-serif text-4xl font-semibold">{{ loading ? '—' : data.summary.totalStaff }}</p>
          <p class="mt-1 text-xs text-white/50">Total akun staff terdaftar</p>
          <NuxtLink to="/admin/settings" class="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-gold hover:text-white">
            Lihat pengaturan
            <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </NuxtLink>
        </div>

        <div class="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
          <h3 class="font-serif text-lg font-semibold text-ink">Akses cepat</h3>
          <div class="mt-3 space-y-2">
            <NuxtLink to="/admin/media" class="flex items-center gap-3 rounded-xl border border-stone-100 px-3 py-2.5 text-xs font-semibold text-stone-600 transition hover:border-brand/30 hover:bg-cream/50 hover:text-brand">
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm2 12 4.5-5 3 3.2L17 12l3 5" /></svg>
              </span>
              Upload foto & video
            </NuxtLink>
            <NuxtLink to="/admin/templates" class="flex items-center gap-3 rounded-xl border border-stone-100 px-3 py-2.5 text-xs font-semibold text-stone-600 transition hover:border-brand/30 hover:bg-cream/50 hover:text-brand">
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-leaf-soft text-leaf">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1-1h6v16H5a1 1 0 0 1-1-1V5Zm9-1h6a1 1 0 0 1 1 1v5h-7V4Z" /></svg>
              </span>
              Atur template
            </NuxtLink>
            <NuxtLink to="/admin/settings" class="flex items-center gap-3 rounded-xl border border-stone-100 px-3 py-2.5 text-xs font-semibold text-stone-600 transition hover:border-brand/30 hover:bg-cream/50 hover:text-brand">
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" /></svg>
              </span>
              Pengaturan akun
            </NuxtLink>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DashboardData } from '~/types/admin'
import {
  formatAdminDate,
  invitationStatusClass,
  invitationStatusLabel,
} from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const loading = ref(true)
const errorMessage = ref('')

const data = ref<DashboardData>({
  summary: {
    totalInvitations: 0,
    publishedInvitations: 0,
    draftInvitations: 0,
    totalTemplates: 0,
    activeTemplates: 0,
    expiringSoon: 0,
    totalStaff: 0,
  },
  recentInvitations: [],
})

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: DashboardData }>('/api/v1/admin/dashboard')
    data.value = response.data
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat data dashboard.')
  }
  finally {
    loading.value = false
  }
}

onMounted(load)

useHead({ title: 'Dashboard Admin' })
</script>
