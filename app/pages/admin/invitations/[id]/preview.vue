<template>
  <div class="min-h-screen bg-white">
    <div v-if="loading" class="flex min-h-screen items-center justify-center bg-[#fbf8f2]">
      <div class="text-center">
        <div class="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-stone-200 border-t-brand" />
        <p class="mt-4 text-sm font-medium text-stone-500">Menyiapkan preview undangan…</p>
      </div>
    </div>

    <div v-else-if="!payload" class="flex min-h-screen items-center justify-center bg-[#fbf8f2] px-6">
      <div class="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <h1 class="font-serif text-2xl font-semibold text-ink">Preview tidak tersedia</h1>
        <p class="mt-2 text-sm leading-relaxed text-stone-500">{{ errorMessage }}</p>
        <button type="button" class="mt-5 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white" @click="closePreview">
          Tutup Tab
        </button>
      </div>
    </div>

    <component
      :is="TemplateComponent"
      v-else-if="TemplateComponent"
      :data="invitationData"
      :template-name="templateName"
      v-bind="themeProps"
    />

    <div v-else class="flex min-h-screen items-center justify-center bg-[#fbf8f2] px-6">
      <div class="max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <h1 class="font-serif text-2xl font-semibold text-ink">Komponen template tidak ditemukan</h1>
        <p class="mt-2 text-sm leading-relaxed text-stone-500">Template “{{ templateName }}” tidak terdaftar pada aplikasi.</p>
        <button type="button" class="mt-5 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white" @click="closePreview">
          Tutup Tab
        </button>
      </div>
    </div>

    <!-- Kontrol preview: mengambang di atas cover undangan. -->
    <div class="fixed left-4 top-4 z-[120] flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/90 py-1.5 pl-3.5 pr-1.5 text-xs shadow-lg backdrop-blur">
      <span class="flex items-center gap-1.5 font-bold text-stone-600">
        <span class="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Mode Preview
      </span>
      <span class="hidden text-stone-400 sm:inline">Draft tidak memengaruhi undangan publik</span>
      <button
        type="button"
        class="rounded-full bg-stone-900 px-3 py-1.5 font-bold text-white transition hover:bg-stone-700"
        @click="closePreview"
      >
        Tutup
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { resolveTemplateComponent } from '~/components/invitation/templates/registry'
import { contentToInvitationData } from '~/utils/invitation-mapping'
import { fontLinkTags, templateFontUrls } from '~/utils/invitation-fonts'
import { isThemeable, themeFontUrls } from '~/utils/invitation-theme'
import type { AdminInvitationContent } from '~/types/admin'

definePageMeta({ layout: false, middleware: 'admin' })

interface PreviewPayload {
  id: string
  title: string
  template: {
    slug: string
    name: string
    component: string
    theme?: Record<string, unknown>
  }
  content: AdminInvitationContent
}

const STORAGE_PREFIX = 'katha-preview-'

const route = useRoute()
const id = String(route.params.id ?? '')
const payload = ref<PreviewPayload | null>(null)
const loading = ref(true)
const errorMessage = ref('Preview ini membutuhkan sesi admin. Buka ulang dari halaman editor undangan.')

const TemplateComponent = computed(() => {
  const component = payload.value?.template.component
  return component ? resolveTemplateComponent(component) : undefined
})

const templateName = computed(() => payload.value?.template.name ?? 'Katha')

const themeProps = computed(() => {
  const template = payload.value?.template
  return template && isThemeable(template.component) ? { theme: template.theme ?? {} } : {}
})

const invitationData = computed(() => {
  if (!payload.value) {
    return null
  }

  return contentToInvitationData(payload.value.content)
})

function readSessionPreview(): PreviewPayload | null {
  try {
    const key = `${STORAGE_PREFIX}${id}`
    // Editor menulis payload ke localStorage agar tetap terbaca pada tab baru
    // yang dibuka dengan `noopener`. Hapus setelah dibaca agar tidak basi.
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key)

    if (!raw) {
      return null
    }

    localStorage.removeItem(key)
    sessionStorage.removeItem(key)

    return JSON.parse(raw) as PreviewPayload
  }
  catch {
    return null
  }
}

async function loadPreview(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  const sessionPayload = readSessionPreview()

  if (sessionPayload) {
    payload.value = sessionPayload
    loading.value = false
    return
  }

  // Fallback: buka preview langsung dari URL (draft terbaru dari API admin).
  try {
    const response = await $fetch<{ ok: true, data: PreviewPayload }>(
      `/api/v1/admin/invitations/${encodeURIComponent(id)}/preview`,
      { credentials: 'same-origin' },
    )
    payload.value = response.data
  }
  catch {
    payload.value = null
    errorMessage.value = 'Draft undangan tidak dapat dimuat. Pastikan Anda masih masuk sebagai admin, lalu buka preview dari editor.'
  }
  finally {
    loading.value = false
  }
}

function closePreview(): void {
  if (import.meta.client) {
    window.close()
  }
}

onMounted(() => {
  void loadPreview()
})

useHead({
  title: () => payload.value?.title ? `Preview — ${payload.value.title}` : 'Preview Undangan',
  link: () => fontLinkTags([
    ...templateFontUrls(payload.value?.template.component ?? 'aurelia'),
    ...themeFontUrls(payload.value?.template.theme),
  ]),
  meta: [{ name: 'robots', content: 'noindex,nofollow' }],
  htmlAttrs: { class: 'template-route' },
})
</script>
