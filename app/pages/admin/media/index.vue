<template>
  <div>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Kelola foto, video, dan audio yang dipakai pada undangan. File disimpan di storage, bukan di dalam database. Gambar JPG/PNG di atas 1 MB otomatis dikompres ke WebP agar undangan tetap ringan.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <input
          ref="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,video/ogg,audio/mpeg,audio/wav,audio/ogg,audio/mp4"
          multiple
          class="hidden"
          @change="handleUpload"
        >
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60"
          :disabled="uploading"
          @click="fileInput?.click()"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          {{ uploading ? 'Mengunggah…' : 'Unggah Media' }}
        </button>
      </div>
    </div>

    <div
      v-if="uploadProgress"
      class="mb-5 rounded-xl border border-stone-200/80 bg-white px-4 py-3 shadow-sm"
    >
      <div class="flex items-center justify-between gap-3 text-xs font-semibold text-stone-600">
        <span class="truncate">{{ uploadProgress.name }}</span>
        <span class="shrink-0 tabular-nums">{{ uploadProgress.compressing ? 'Kompres WebP…' : `${uploadProgress.percent}%` }}</span>
      </div>
      <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
        <div
          class="h-full rounded-full bg-brand transition-[width] duration-200"
          :style="{ width: `${uploadProgress.percent}%` }"
        />
      </div>
      <p class="mt-1.5 text-[11px] text-stone-400">
        {{ uploadProgress.compressing ? 'Mengompres gambar ke WebP agar undangan tetap ringan…' : uploadProgress.percent < 100 ? 'Mengunggah ke storage…' : 'Memverifikasi file…' }}
      </p>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="mb-5 grid gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Total aset</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ items.length }}</p>
      </div>
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Gambar</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ imageCount }}</p>
      </div>
      <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Video & audio</p>
        <p class="mt-2 font-serif text-2xl font-semibold text-ink">{{ videoCount + audioCount }}</p>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <button
        v-for="filter in filters"
        :key="filter.value"
        type="button"
        class="rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ring-inset transition"
        :class="kindFilter === filter.value ? 'bg-stone-900 text-white ring-stone-900' : 'bg-white text-stone-500 ring-stone-200 hover:text-stone-800'"
        @click="kindFilter = filter.value"
      >
        {{ filter.label }}
      </button>
      <span class="ml-auto text-xs text-stone-400">{{ filteredItems.length }} ditampilkan</span>
    </div>

    <div v-if="loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div v-for="i in 8" :key="i" class="h-56 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    </div>

    <div v-else-if="filteredItems.length === 0" class="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cream text-brand">
        <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm2 12 4.5-5 3 3.2L17 12l3 5" /></svg>
      </span>
      <h3 class="mt-4 font-serif text-xl font-semibold text-ink">{{ kindFilter ? 'Tidak ada media jenis ini' : 'Belum ada media' }}</h3>
      <p class="mt-1 text-sm text-stone-500">Unggah gambar (maks 8 MB), video (maks 64 MB), atau audio (maks 20 MB).</p>
      <button type="button" class="mt-5 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white" @click="fileInput?.click()">Unggah Media</button>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article v-for="asset in filteredItems" :key="asset.id" class="group overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition hover:shadow-md">
        <div class="relative aspect-[4/3] overflow-hidden bg-stone-100">
          <img v-if="asset.kind === 'image'" :src="asset.url" :alt="asset.originalName" class="h-full w-full object-cover transition duration-500 group-hover:scale-105">
          <video v-else-if="asset.kind === 'video'" :src="asset.url" preload="metadata" muted class="h-full w-full bg-stone-900 object-cover" />
          <div v-else class="flex h-full items-center justify-center bg-gradient-to-br from-stone-800 to-stone-950 text-white/70">
            <svg viewBox="0 0 24 24" class="h-10 w-10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
          </div>
          <span class="absolute left-2.5 top-2.5 rounded-full bg-stone-950/70 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-white backdrop-blur">{{ kindLabel(asset.kind) }}</span>
          <span
            v-if="asset.storageDriver"
            class="absolute right-2.5 top-2.5 rounded-full bg-white/85 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-stone-600 backdrop-blur"
            :title="asset.storageDriver === 'r2' ? 'Disimpan di Cloudflare R2' : 'Disimpan di disk server'"
          >{{ asset.storageDriver === 'r2' ? 'R2' : 'Lokal' }}</span>
        </div>

        <div class="p-3.5">
          <p class="truncate text-sm font-semibold text-ink" :title="asset.originalName">{{ asset.originalName }}</p>
          <p class="mt-0.5 text-[10px] text-stone-400">{{ formatAdminBytes(asset.sizeBytes) }} · {{ formatAdminDate(asset.createdAt, true) }}</p>

          <div class="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5">
            <button type="button" class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-stone-600 transition hover:bg-stone-100" @click="copyUrl(asset)">
              <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></svg>
              {{ copiedId === asset.id ? 'Tersalin' : 'Salin URL' }}
            </button>
            <div class="flex items-center gap-0.5">
              <a :href="asset.url" target="_blank" rel="noopener noreferrer" class="rounded-full p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700" title="Buka media" aria-label="Buka media">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" /></svg>
              </a>
              <button type="button" class="rounded-full p-2 text-stone-400 transition hover:bg-rose-50 hover:text-rose-500" title="Hapus media" aria-label="Hapus media" @click="askDelete(asset)">
                <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v5M14 11v5" /></svg>
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <p class="mt-6 text-[11px] leading-relaxed text-stone-400">
      Media yang dihapus akan dilepas dari penyimpanan. Jika masih dipakai di konten undangan, gambar atau video pada undangan tersebut tidak akan tampil.
    </p>

    <AdminConfirmDialog
      :open="Boolean(deletingAsset)"
      title="Hapus media?"
      :message="deletingAsset ? `Aset “${deletingAsset.originalName}” akan dihapus permanen dari storage. Tindakan ini tidak dapat dibatalkan.` : ''"
      confirm-label="Hapus Media"
      danger
      :loading="deleting"
      @close="deletingAsset = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { AdminMediaAsset } from '~/types/admin'
import { formatAdminBytes, formatAdminDate } from '~/utils/admin-format'
import { imageSourceLimitBytes } from '~/utils/image-compression'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const MAX_BYTES_BY_KIND: Record<AdminMediaAsset['kind'], number> = {
  image: 8 * 1024 * 1024,
  video: 64 * 1024 * 1024,
  audio: 20 * 1024 * 1024,
}

const { adminFetch, uploadMedia, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const items = ref<AdminMediaAsset[]>([])
const loading = ref(true)
const errorMessage = ref('')
const kindFilter = ref<'' | AdminMediaAsset['kind']>('')
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
/** Progres upload aktif: nama file + persentase 0–100. */
const uploadProgress = ref<{ name: string, percent: number, compressing?: boolean } | null>(null)
const deletingAsset = ref<AdminMediaAsset | null>(null)
const deleting = ref(false)
const copiedId = ref('')

const filters = [
  { label: 'Semua', value: '' as const },
  { label: 'Gambar', value: 'image' as const },
  { label: 'Video', value: 'video' as const },
  { label: 'Audio', value: 'audio' as const },
]

const imageCount = computed(() => items.value.filter(item => item.kind === 'image').length)
const videoCount = computed(() => items.value.filter(item => item.kind === 'video').length)
const audioCount = computed(() => items.value.filter(item => item.kind === 'audio').length)
const filteredItems = computed(() => kindFilter.value ? items.value.filter(item => item.kind === kindFilter.value) : items.value)

function kindLabel(kind: AdminMediaAsset['kind']): string {
  return kind === 'image' ? 'Gambar' : kind === 'video' ? 'Video' : 'Audio'
}

function detectKind(file: File): AdminMediaAsset['kind'] | null {
  if (file.type.startsWith('image/')) return 'image'
  if (file.type.startsWith('video/')) return 'video'
  if (file.type.startsWith('audio/')) return 'audio'

  // Sebagian browser/OS tidak mengisi `file.type` (mis. `application/octet-stream`).
  const extension = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase()

  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(extension)) return 'image'
  if (['mp4', 'webm', 'mov', 'ogv'].includes(extension)) return 'video'
  if (['mp3', 'wav', 'ogg', 'm4a'].includes(extension)) return 'audio'

  return null
}

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: { items: AdminMediaAsset[] } }>('/api/v1/admin/media')
    items.value = response.data.items
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat media library.')
  }
  finally {
    loading.value = false
  }
}

async function handleUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''

  if (files.length === 0) return
  uploading.value = true

  let success = 0

  for (const file of files) {
    const kind = detectKind(file)

    if (!kind) {
      toast.error(`Tipe file ${file.name} tidak didukung.`)
      continue
    }

    const limit = kind === 'image'
      ? imageSourceLimitBytes(file, MAX_BYTES_BY_KIND[kind])
      : MAX_BYTES_BY_KIND[kind]

    if (file.size > limit) {
      toast.error(`${file.name} melebihi batas ${Math.round(MAX_BYTES_BY_KIND[kind] / (1024 * 1024))} MB.`)
      continue
    }

    uploadProgress.value = { name: file.name, percent: 0 }

    try {
      // Media library tidak terikat undangan: hanya staff yang boleh upload
      // tanpa `invitationId` (server menolak undangan pada kondisi ini).
      const asset = await uploadMedia(file, {
        onCompress: (state) => {
          if (uploadProgress.value?.name === file.name) {
            uploadProgress.value = { name: file.name, percent: 0, compressing: state === 'start' }
          }
        },
        onProgress: percent => {
          if (uploadProgress.value?.name === file.name) {
            uploadProgress.value = { name: file.name, percent, compressing: false }
          }
        },
      })
      items.value = [asset, ...items.value]
      success += 1
    }
    catch (error) {
      toast.error(getErrorMessage(error, `Gagal mengunggah ${file.name}.`))
    }
  }

  uploading.value = false
  uploadProgress.value = null

  if (success > 0) {
    toast.success(`${success} media berhasil diunggah.`)
  }
}

async function copyUrl(asset: AdminMediaAsset): Promise<void> {
  const absolute = asset.url.startsWith('http') ? asset.url : `${window.location.origin}${asset.url}`

  try {
    await navigator.clipboard.writeText(absolute)
    copiedId.value = asset.id
    toast.success('URL media disalin.')
    window.setTimeout(() => {
      if (copiedId.value === asset.id) copiedId.value = ''
    }, 2000)
  }
  catch {
    toast.error('Gagal menyalin URL. Buka media lalu salin dari address bar.')
  }
}

function askDelete(asset: AdminMediaAsset): void {
  deletingAsset.value = asset
}

async function confirmDelete(): Promise<void> {
  if (!deletingAsset.value) return
  deleting.value = true

  try {
    await adminFetch(`/api/v1/admin/media/${deletingAsset.value.id}`, { method: 'DELETE' })
    items.value = items.value.filter(item => item.id !== deletingAsset.value?.id)
    toast.success('Media berhasil dihapus.')
    deletingAsset.value = null
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal menghapus media.'))
  }
  finally {
    deleting.value = false
  }
}

onMounted(load)

useHead({ title: 'Media Library' })
</script>
