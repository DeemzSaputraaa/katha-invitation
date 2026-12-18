<template>
  <div>
    <label :for="inputId" class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">{{ label }}</label>

    <div class="rounded-xl border border-stone-200 bg-stone-50/60 p-3">
      <div v-if="modelValue" class="mb-3 overflow-hidden rounded-lg border border-stone-200 bg-white">
        <img v-if="kind === 'image'" :src="modelValue" :alt="label" class="max-h-52 w-full object-cover">
        <video v-else-if="kind === 'video'" :src="modelValue" controls class="max-h-52 w-full bg-stone-900" />
        <audio v-else :src="modelValue" controls class="w-full p-2" />
      </div>
      <div v-else class="mb-3 flex h-24 items-center justify-center rounded-lg border border-dashed border-stone-300 bg-white text-xs font-medium text-stone-400">
        Belum ada media
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-stone-700 shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-50 disabled:opacity-60" :disabled="busy" @click="fileInput?.click()">
          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          {{ buttonLabel }}
        </button>
        <button v-if="modelValue" type="button" class="rounded-full px-2.5 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-50" @click="emit('update:modelValue', '')">
          Hapus
        </button>
        <span class="text-[10px] text-stone-400">{{ hint || acceptLabel }}</span>
      </div>

      <div v-if="busy" class="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-stone-200">
        <div class="h-full rounded-full bg-brand transition-[width] duration-200" :style="{ width: `${uploadPercent}%` }" />
      </div>

      <input :id="inputId" ref="fileInput" type="file" class="hidden" :accept="accept" @change="handleFile">

      <input
        :value="modelValue"
        type="text"
        class="mt-3 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700 outline-none transition focus:border-brand"
        placeholder="atau tempel URL media…"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminMediaAsset } from '~/types/admin'
import type { MediaCompressionInfo } from '~/composables/useMediaUpload'
import { formatAdminBytes } from '~/utils/admin-format'
import { imageSourceLimitBytes } from '~/utils/image-compression'

const props = withDefaults(defineProps<{
  modelValue: string
  label: string
  kind?: 'image' | 'video' | 'audio'
  hint?: string
  /** Undangan pemilik media; dipakai server untuk pemeriksaan ownership. */
  invitationId?: string
}>(), {
  kind: 'image',
  hint: '',
  invitationId: '',
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { uploadMedia, errorMessage } = useAdminApi()
const toast = useAdminToast()
const inputId = useId()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const compressing = ref(false)
const uploadPercent = ref(0)
/** Ringkasan hasil kompresi terakhir (untuk pesan sukses). */
const lastCompression = ref<MediaCompressionInfo | null>(null)
const busy = computed(() => uploading.value || compressing.value)
const buttonLabel = computed(() => {
  if (compressing.value) return 'Mengompres…'
  if (uploading.value) return `Mengunggah ${uploadPercent.value}%`
  return 'Unggah'
})

/** Pesan sukses; menyebut penghematan bila gambar dikompres ke WebP. */
const compressionNotice = computed(() => {
  const info = lastCompression.value

  if (!info) {
    return null
  }

  return `Gambar dikompres ke WebP: ${formatAdminBytes(info.originalBytes)} → ${formatAdminBytes(info.finalBytes)}.`
})
const accept = computed(() => {
  if (props.kind === 'video') return 'video/mp4,video/webm,video/quicktime,video/ogg'
  if (props.kind === 'audio') return 'audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4'
  return 'image/jpeg,image/png,image/webp,image/gif,image/avif'
})

const acceptLabel = computed(() => {
  if (props.kind === 'video') return 'MP4/WebM, maks 64 MB'
  if (props.kind === 'audio') return 'MP3/WAV, maks 20 MB'
  return 'JPG/PNG/WebP, maks 8 MB (JPG/PNG > 1 MB otomatis jadi WebP)'
})

const maxBytes = computed(() => props.kind === 'video' ? 64 * 1024 * 1024 : props.kind === 'audio' ? 20 * 1024 * 1024 : 8 * 1024 * 1024)

/** Batas file yang boleh dipilih; JPG/PNG besar tetap boleh karena dikompres ke WebP. */
function sourceLimitFor(file: File): number {
  if (props.kind !== 'image') {
    return maxBytes.value
  }

  return imageSourceLimitBytes(file, maxBytes.value)
}

async function handleFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file) {
    return
  }

  if (file.size > sourceLimitFor(file)) {
    const limitMb = Math.round(sourceLimitFor(file) / (1024 * 1024))
    toast.error(`Ukuran file melebihi batas ${limitMb} MB.`)
    return
  }

  uploading.value = true
  compressing.value = false
  uploadPercent.value = 0
  lastCompression.value = null

  try {
    const asset: AdminMediaAsset = await uploadMedia(file, {
      invitationId: props.invitationId || null,
      onCompress: (state, info) => {
        compressing.value = state === 'start'
        if (state === 'done') {
          lastCompression.value = info
        }
      },
      onProgress: (percent) => {
        uploadPercent.value = percent
      },
    })
    emit('update:modelValue', asset.url)
    toast.success(compressionNotice.value ?? 'Media berhasil diunggah.')
  }
  catch (error) {
    toast.error(errorMessage(error, 'Gagal mengunggah media.'))
  }
  finally {
    uploading.value = false
    compressing.value = false
    uploadPercent.value = 0
  }
}
</script>
