<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Kelola identitas, thumbnail, foto demo mempelai, cover kiri, galeri, status, dan komponen desain setiap template. Template nonaktif tidak bisa dipakai untuk undangan baru.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:opacity-60" :disabled="syncing" @click="syncFromCatalog">
          <svg viewBox="0 0 24 24" class="h-4 w-4" :class="{ 'animate-spin': syncing }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" /></svg>
          {{ syncing ? 'Menyinkronkan…' : 'Sinkronkan Katalog' }}
        </button>
        <button type="button" class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep" @click="openCreate">
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Template Baru
        </button>
      </div>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="mb-5 flex flex-wrap items-center gap-2">
      <span class="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-500 ring-1 ring-stone-200">{{ templates.length }} template</span>
      <span class="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">{{ activeCount }} aktif</span>
      <span class="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-500">{{ templates.length - activeCount }} nonaktif</span>
    </div>

    <div v-if="loading" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="i in 3" :key="i" class="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    </div>

    <div v-else-if="templates.length === 0" class="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-brand">
        <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1-1h6v16H5a1 1 0 0 1-1-1V5Zm9-1h6a1 1 0 0 1 1 1v5h-7V4Z" /></svg>
      </span>
      <h3 class="mt-4 font-serif text-xl font-semibold text-ink">Belum ada template di database</h3>
      <p class="mx-auto mt-1 max-w-md text-sm text-stone-500">Jalankan <code class="rounded bg-stone-100 px-1.5 py-0.5 text-xs">npm run db:seed</code> untuk template awal, atau tambahkan template baru.</p>
      <button type="button" class="mt-5 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white" @click="openCreate">Tambah Template</button>
    </div>

    <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="template in templates" :key="template.id" class="group overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition hover:shadow-md">
        <div class="relative aspect-[16/10] overflow-hidden bg-stone-100">
          <img v-if="template.previewImage" :src="template.previewImage" :alt="`Thumbnail ${template.name}`" class="h-full w-full object-cover transition duration-500 group-hover:scale-105">
          <div v-else class="flex h-full items-center justify-center text-stone-400">
            <svg viewBox="0 0 24 24" class="h-9 w-9" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm2 12 4.5-5 3 3.2L17 12l3 5" /></svg>
          </div>
          <span class="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset backdrop-blur" :class="template.isActive ? 'bg-emerald-50/90 text-emerald-700 ring-emerald-200' : 'bg-stone-100/90 text-stone-500 ring-stone-200'">
            {{ template.isActive ? 'Aktif' : 'Nonaktif' }}
          </span>
          <span class="absolute right-3 top-3 rounded-full bg-stone-950/60 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">{{ template.category }}</span>
        </div>

        <div class="p-4">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="truncate font-serif text-xl font-semibold text-ink">{{ template.name }}</h3>
              <p class="mt-0.5 text-[11px] text-stone-400">/{{ template.slug }} · komponen {{ template.component }}</p>
            </div>
          </div>
          <p class="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-stone-500">{{ template.description }}</p>

          <div class="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
            <span class="text-[11px] text-stone-400">{{ template.invitationCount }} undangan</span>
            <div class="flex items-center gap-1">
              <a :href="demoPath(isThemeable(template.component) ? template.slug : template.component)" target="_blank" rel="noopener noreferrer" class="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700" title="Preview template" aria-label="Preview template">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /></svg>
              </a>
              <button type="button" class="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700" :title="template.isActive ? 'Nonaktifkan' : 'Aktifkan'" :aria-label="template.isActive ? 'Nonaktifkan template' : 'Aktifkan template'" @click="toggleActive(template)">
                <svg v-if="template.isActive" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14" /></svg>
                <svg v-else viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 4 13 8-13 8V4Z" /></svg>
              </button>
              <button type="button" class="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700" title="Edit" aria-label="Edit template" @click="openEdit(template)">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" /></svg>
              </button>
              <button type="button" class="rounded-full p-2 text-stone-400 transition hover:bg-rose-50 hover:text-rose-500" title="Hapus" aria-label="Hapus template" @click="askDelete(template)">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v5M14 11v5" /></svg>
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <AdminTemplateFormModal :open="formOpen" :template="editingTemplate" @close="formOpen = false" @saved="handleSaved" />

    <AdminConfirmDialog
      :open="Boolean(deletingTemplate)"
      title="Hapus template?"
      :message="deletingTemplate ? `Template ${deletingTemplate.name} akan dihapus permanen. Template yang masih dipakai undangan tidak dapat dihapus.` : ''"
      confirm-label="Hapus Template"
      danger
      :loading="deleting"
      @close="deletingTemplate = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { demoPath } from '~/data/templates'
import type { AdminTemplate } from '~/types/admin'
import { isThemeable } from '~/utils/invitation-theme'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const templates = ref<AdminTemplate[]>([])
const loading = ref(true)
const errorMessage = ref('')
const formOpen = ref(false)
const editingTemplate = ref<AdminTemplate | null>(null)
const deletingTemplate = ref<AdminTemplate | null>(null)
const deleting = ref(false)
const syncing = ref(false)

const activeCount = computed(() => templates.value.filter(template => template.isActive).length)

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: { items: AdminTemplate[] } }>('/api/v1/admin/templates')
    templates.value = response.data.items
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat template.')
  }
  finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingTemplate.value = null
  formOpen.value = true
}

function openEdit(template: AdminTemplate): void {
  editingTemplate.value = template
  formOpen.value = true
}

function handleSaved(): void {
  formOpen.value = false
  void load()
}

async function toggleActive(template: AdminTemplate): Promise<void> {
  try {
    await adminFetch(`/api/v1/admin/templates/${template.id}`, {
      method: 'PATCH',
      body: { isActive: !template.isActive },
    })

    template.isActive = !template.isActive
    toast.success(`Template ${template.name} ${template.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`)
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal mengubah status template.'))
  }
}

function askDelete(template: AdminTemplate): void {
  deletingTemplate.value = template
}

async function confirmDelete(): Promise<void> {
  if (!deletingTemplate.value) return
  deleting.value = true

  try {
    await adminFetch(`/api/v1/admin/templates/${deletingTemplate.value.id}`, { method: 'DELETE' })
    toast.success('Template berhasil dihapus.')
    deletingTemplate.value = null
    await load()
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal menghapus template.'))
  }
  finally {
    deleting.value = false
  }
}

async function syncFromCatalog(): Promise<void> {
  syncing.value = true

  try {
    const response = await adminFetch<{ ok: true, data: { added: number, total: number } }>('/api/v1/admin/templates/sync', {
      method: 'POST',
    })

    if (response.data.added > 0) {
      toast.success(`${response.data.added} template katalog ditambahkan ke admin.`)
      await load()
    }
    else {
      toast.success('Semua template katalog sudah tersedia di admin.')
    }
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal menyinkronkan template katalog.'))
  }
  finally {
    syncing.value = false
  }
}

onMounted(load)

useHead({ title: 'Manajemen Template' })
</script>
