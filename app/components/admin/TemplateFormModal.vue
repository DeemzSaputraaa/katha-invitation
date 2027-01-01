<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-[70] flex items-end justify-center bg-stone-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" @click.self="$emit('close')">
        <div class="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" role="dialog" aria-modal="true" aria-label="Form template">
          <div class="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stone-100 bg-white/95 px-6 py-4 backdrop-blur">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">{{ isEdit ? 'Edit template' : 'Template baru' }}</p>
              <h2 class="mt-1 font-serif text-2xl font-semibold text-ink">{{ isEdit ? form.name || 'Template' : 'Tambahkan template' }}</h2>
            </div>
            <button type="button" class="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Tutup" @click="$emit('close')">
              <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <form class="space-y-5 p-6" @submit.prevent="save">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Nama template</label>
                <input v-model="form.name" required maxlength="120" class="admin-input" placeholder="Aurelia">
              </div>
              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Slug identitas</label>
                <input v-model="form.slug" required maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" class="admin-input" placeholder="aurelia-premium">
                <p class="mt-1 text-[10px] text-stone-400">Unik; tidak menimpa template lain.</p>
              </div>
              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Komponen desain</label>
                <select v-model="form.component" required class="admin-input">
                  <option v-for="component in ADMIN_TEMPLATE_COMPONENTS" :key="component.value" :value="component.value">{{ component.label }}</option>
                </select>
              </div>
              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Kategori</label>
                <select v-model="form.category" required class="admin-input">
                  <option v-for="category in ADMIN_TEMPLATE_CATEGORIES" :key="category" :value="category">{{ category }}</option>
                </select>
              </div>
              <div>
                <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Urutan tampil</label>
                <input v-model.number="form.sortOrder" type="number" min="-1000" max="1000" class="admin-input">
              </div>
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Deskripsi</label>
              <textarea v-model="form.description" required maxlength="2000" rows="3" class="admin-input resize-y" placeholder="Karakter visual dan suasana template…" />
            </div>

            <div v-if="isThemeable(form.component)" class="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Warna & Font</p>
              <p class="mt-1 text-xs leading-relaxed text-stone-500">
                Berlaku untuk demo dan semua undangan yang memakai template ini. Pilih latar gelap dan teks terang agar terbaca di atas video.
              </p>
              <div class="mt-4 grid gap-4 sm:grid-cols-3">
                <label v-for="field in colorFields" :key="field.key" class="block text-xs font-semibold text-stone-600">
                  {{ field.label }}
                  <input v-model="form.theme[field.key]" type="color" class="mt-1.5 h-10 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1">
                </label>
              </div>
              <label class="mt-4 block text-xs font-semibold text-stone-600">
                Font judul
                <select v-model="form.theme.font" class="admin-input mt-1.5">
                  <option v-for="(font, key) in themeFonts" :key="key" :value="key">{{ font.label }}</option>
                </select>
              </label>
              <div class="mt-4 rounded-xl px-4 py-6 text-center" :style="{ background: form.theme.background, color: form.theme.text }">
                <p class="text-3xl" :style="{ color: form.theme.accent, fontFamily: themeFonts[form.theme.font].family }">Nadia & Arga</p>
                <p class="mt-1 text-xs">Contoh teks undangan</p>
              </div>
              <button type="button" class="mt-3 text-xs font-bold text-stone-500 underline" @click="form.theme = defaultFormTheme()">Kembalikan warna bawaan</button>
            </div>

            <AdminMediaField v-model="form.previewImage" label="Thumbnail template" kind="image" hint="Gunakan gambar potret/landscape yang mewakili desain." />

            <div class="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Foto Demo Template</p>
              <p class="mt-1 text-xs leading-relaxed text-stone-500">
                Tampil di halaman demo
                <code class="rounded bg-stone-200/70 px-1 py-0.5 text-[11px]">/{{ form.slug || 'slug' }}</code>.
                Kosongkan field untuk memakai foto bawaan template; template lain tidak ikut berubah.
                Hanya field yang didukung desain template ini yang ditampilkan.
              </p>
              <div class="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminMediaField v-model="form.demoPhotos.person1" label="Foto mempelai pria" kind="image" hint="Kosongkan untuk foto demo bawaan." />
                <AdminMediaField v-model="form.demoPhotos.person2" label="Foto mempelai wanita" kind="image" hint="Kosongkan untuk foto demo bawaan." />
              </div>
              <div class="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminMediaField v-model="form.demoPhotos.coverImage" label="Foto cover utama / kanan" kind="image" hint="Kosongkan untuk foto cover demo bawaan." />
                <AdminMediaField v-if="capabilities.leftCoverImage" v-model="form.demoPhotos.leftCoverImage" label="Foto cover kiri (panel opening)" kind="image" hint="Kosongkan untuk memakai foto cover utama." />
              </div>
              <div v-if="capabilities.heroBackground || capabilities.closingImage" class="mt-4 grid gap-4 sm:grid-cols-2">
                <AdminMediaField
                  v-if="capabilities.heroBackground"
                  v-model="form.demoPhotos.heroImage"
                  label="Foto background hero"
                  kind="image"
                  hint="Kosongkan untuk memakai foto hero bawaan template."
                />
                <AdminMediaField
                  v-if="capabilities.closingImage"
                  v-model="form.demoPhotos.closingImage"
                  label="Foto penutup (closing)"
                  kind="image"
                  hint="Kosongkan untuk memakai foto penutup bawaan template."
                />
              </div>

              <div v-if="capabilities.storyPhotos" class="mt-5 border-t border-stone-200 pt-4">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Love Story Demo</p>
                    <p class="mt-1 text-xs leading-relaxed text-stone-500">
                      Tambah bab cerita dan pasang fotonya. Hapus semua bab untuk memakai cerita bawaan template.
                    </p>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-stone-700 shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-50"
                    @click="addDemoStory"
                  >
                    <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
                    Tambah Cerita
                  </button>
                </div>

                <div v-if="form.demoPhotos.story.length === 0" class="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-4 py-6 text-center text-xs text-stone-400">
                  Belum ada cerita demo. Halaman demo memakai love story bawaan template.
                </div>
                <div v-else class="mt-3 space-y-3">
                  <article v-for="(item, index) in form.demoPhotos.story" :key="index" class="rounded-xl border border-stone-200 bg-white p-3">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Cerita {{ index + 1 }}</span>
                      <div class="flex items-center gap-0.5">
                        <button type="button" class="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === 0" aria-label="Naikkan cerita" @click="moveDemoStory(index, -1)">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                        </button>
                        <button type="button" class="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === form.demoPhotos.story.length - 1" aria-label="Turunkan cerita" @click="moveDemoStory(index, 1)">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        <button type="button" class="rounded p-1 text-rose-400 hover:bg-rose-50" aria-label="Hapus cerita" @click="removeDemoStory(index)">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                        </button>
                      </div>
                    </div>
                    <div class="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-stone-400">Judul</label>
                        <input v-model="item.title" maxlength="160" class="admin-input" placeholder="Pertama bertemu">
                      </div>
                      <div>
                        <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-stone-400">Tanggal / tahun</label>
                        <input v-model="item.year" maxlength="40" class="admin-input" placeholder="2019">
                      </div>
                      <div class="sm:col-span-2">
                        <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-stone-400">Deskripsi</label>
                        <textarea v-model="item.text" rows="2" maxlength="4000" class="admin-input resize-y" placeholder="Ceritakan momen ini…" />
                      </div>
                      <div class="sm:col-span-2">
                        <AdminMediaField v-model="item.photo" label="Foto cerita" kind="image" hint="Kosongkan bila bab ini tanpa foto." />
                      </div>
                    </div>
                  </article>
                </div>
              </div>

              <div v-if="capabilities.gallery" class="mt-5 border-t border-stone-200 pt-4">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Galeri Foto Demo</p>
                    <p class="mt-1 text-xs leading-relaxed text-stone-500">
                      Unggah satu atau beberapa foto sekaligus. Kosongkan untuk memakai galeri bawaan template.
                    </p>
                  </div>
                  <div>
                    <input ref="galleryInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple class="hidden" @change="handleGalleryUpload">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-stone-700 shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-50 disabled:opacity-60"
                      :disabled="galleryUploading > 0"
                      @click="galleryInput?.click()"
                    >
                      {{ galleryUploading ? `Mengunggah ${galleryUploading}…` : 'Unggah Foto Galeri' }}
                    </button>
                  </div>
                </div>

                <div v-if="form.demoPhotos.gallery.length === 0" class="mt-3 rounded-xl border border-dashed border-stone-300 bg-white px-4 py-6 text-center text-xs text-stone-400">
                  Belum ada foto galeri demo.
                </div>
                <div v-else class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <figure v-for="(src, index) in form.demoPhotos.gallery" :key="src + index" class="overflow-hidden rounded-xl border border-stone-200 bg-white">
                    <img :src="src" :alt="`Foto galeri demo ${index + 1}`" class="aspect-[4/3] w-full object-cover">
                    <figcaption class="flex items-center justify-between gap-1 p-1.5">
                      <div class="flex items-center gap-0.5">
                        <button type="button" class="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === 0" aria-label="Geser foto ke kiri" @click="moveGalleryPhoto(index, -1)">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                        </button>
                        <button type="button" class="rounded p-1 text-stone-400 hover:bg-stone-100 disabled:opacity-30" :disabled="index === form.demoPhotos.gallery.length - 1" aria-label="Geser foto ke kanan" @click="moveGalleryPhoto(index, 1)">
                          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                        </button>
                      </div>
                      <button type="button" class="rounded p-1 text-rose-400 hover:bg-rose-50" :aria-label="`Hapus foto galeri ${index + 1}`" @click="removeGalleryPhoto(index)">
                        <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13" /></svg>
                      </button>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </div>

            <label class="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50/60 px-4 py-3">
              <input v-model="form.isActive" type="checkbox" class="h-4 w-4 accent-brand">
              <span>
                <span class="block text-sm font-semibold text-ink">Template aktif</span>
                <span class="block text-xs text-stone-500">Hanya template aktif yang bisa dipilih saat membuat undangan.</span>
              </span>
            </label>

            <p v-if="errorMessage" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium leading-relaxed text-rose-600" role="alert">
              {{ errorMessage }}
            </p>
            <ul v-if="fieldErrors.length" class="space-y-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-600">
              <li v-for="field in fieldErrors" :key="field.path + field.message">• {{ field.message }}</li>
            </ul>

            <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" class="rounded-full border border-stone-200 px-5 py-2.5 text-sm font-semibold text-stone-600 transition hover:bg-stone-50" :disabled="saving" @click="$emit('close')">Batal</button>
              <button type="submit" class="rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60" :disabled="saving">
                {{ saving ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Tambah Template' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { AdminTemplate } from '~/types/admin'
import type { TemplateDemoStoryItem } from '~/types/invitation'
import { ADMIN_TEMPLATE_CATEGORIES, ADMIN_TEMPLATE_COMPONENTS } from '~/data/admin'
import { fontLinkTags, templateFontUrls } from '~/utils/invitation-fonts'
import { defaultThemeColors, isThemeable, normalizeTheme, themeFontUrls, themeFonts, type ThemeFontKey } from '~/utils/invitation-theme'
import { getTemplateMediaCapabilities } from '~/utils/template-media'

const props = defineProps<{
  open: boolean
  template: AdminTemplate | null
}>()

const emit = defineEmits<{ close: [], saved: [template: AdminTemplate] }>()

const { adminFetch, uploadMedia, errorMessage: getErrorMessage, errorFields } = useAdminApi()
const toast = useAdminToast()

function emptyDemoPhotos() {
  return {
    person1: '',
    person2: '',
    coverImage: '',
    leftCoverImage: '',
    heroImage: '',
    closingImage: '',
    story: [] as TemplateDemoStoryItem[],
    gallery: [] as string[],
  }
}

const colorFields = [
  { key: 'background', label: 'Latar' },
  { key: 'text', label: 'Teks' },
  { key: 'accent', label: 'Aksen / judul' },
] as const

function defaultFormTheme(raw?: unknown) {
  return { ...defaultThemeColors, font: 'classic' as ThemeFontKey, ...normalizeTheme(raw) }
}

/** Hanya nilai yang berbeda dari bawaan yang disimpan, agar tampilan asli tidak berubah. */
function themeToSave() {
  const theme: Record<string, string> = {}
  for (const { key } of colorFields) {
    if (form.theme[key] !== defaultThemeColors[key]) theme[key] = form.theme[key]
  }
  if (form.theme.font !== 'classic') theme.font = form.theme.font
  return theme
}

// Font pratinjau dimuat hanya saat dipilih.
useHead({ link: () => props.open ? fontLinkTags([...themeFontUrls(form.theme), ...templateFontUrls(form.component)]) : [] })

const form = reactive({
  name: '',
  slug: '',
  component: 'aurelia',
  category: 'Elegant',
  description: '',
  previewImage: '',
  demoPhotos: emptyDemoPhotos(),
  theme: { ...defaultThemeColors, font: 'classic' as ThemeFontKey },
  isActive: true,
  sortOrder: 0,
})

const capabilities = computed(() => getTemplateMediaCapabilities(form.component))

const saving = ref(false)
const errorMessage = ref('')
const fieldErrors = ref<Array<{ path: string, message: string }>>([])
const isEdit = computed(() => Boolean(props.template))
const galleryInput = ref<HTMLInputElement | null>(null)
const galleryUploading = ref(0)

watch(() => props.open, (open) => {
  if (!open) return
  errorMessage.value = ''
  fieldErrors.value = []

  if (props.template) {
    Object.assign(form, {
      name: props.template.name,
      slug: props.template.slug,
      component: props.template.component,
      category: props.template.category,
      description: props.template.description,
      previewImage: props.template.previewImage,
      theme: defaultFormTheme(props.template.defaultThemeConfig),
      demoPhotos: {
        person1: props.template.demoPhotos?.person1 ?? '',
        person2: props.template.demoPhotos?.person2 ?? '',
        coverImage: props.template.demoPhotos?.coverImage ?? '',
        leftCoverImage: props.template.demoPhotos?.leftCoverImage ?? '',
        heroImage: props.template.demoPhotos?.heroImage ?? '',
        closingImage: props.template.demoPhotos?.closingImage ?? '',
        story: (props.template.demoPhotos?.story ?? []).map(item => ({ ...item })),
        gallery: [...(props.template.demoPhotos?.gallery ?? [])],
      },
      isActive: props.template.isActive,
      sortOrder: props.template.sortOrder,
    })
  }
  else {
    Object.assign(form, {
      name: '',
      slug: '',
      component: 'aurelia',
      category: 'Elegant',
      description: '',
      previewImage: '',
      demoPhotos: emptyDemoPhotos(),
      theme: defaultFormTheme(),
      isActive: true,
      sortOrder: 0,
    })
  }
})

async function save(): Promise<void> {
  errorMessage.value = ''
  fieldErrors.value = []
  saving.value = true

  const body = {
    name: form.name.trim(),
    slug: form.slug.trim().toLowerCase(),
    component: form.component,
    category: form.category,
    description: form.description.trim(),
    previewImage: form.previewImage.trim(),
    demoPhotos: {
      person1: form.demoPhotos.person1.trim(),
      person2: form.demoPhotos.person2.trim(),
      coverImage: form.demoPhotos.coverImage.trim(),
      leftCoverImage: capabilities.value.leftCoverImage ? form.demoPhotos.leftCoverImage.trim() : '',
      heroImage: capabilities.value.heroBackground ? form.demoPhotos.heroImage.trim() : '',
      closingImage: capabilities.value.closingImage ? form.demoPhotos.closingImage.trim() : '',
      story: capabilities.value.storyPhotos
        ? form.demoPhotos.story
            .map(item => ({
              year: item.year.trim(),
              title: item.title.trim(),
              text: item.text.trim(),
              photo: item.photo.trim(),
            }))
            .filter(item => item.year || item.title || item.text || item.photo)
        : [],
      gallery: capabilities.value.gallery
        ? form.demoPhotos.gallery.map(src => src.trim()).filter(Boolean)
        : [],
    },
    ...(isThemeable(form.component) ? { defaultThemeConfig: themeToSave() } : {}),
    isActive: form.isActive,
    sortOrder: Number(form.sortOrder) || 0,
  }

  try {
    const response = props.template
      ? await adminFetch<{ ok: true, data: AdminTemplate }>(`/api/v1/admin/templates/${props.template.id}`, { method: 'PATCH', body })
      : await adminFetch<{ ok: true, data: AdminTemplate }>('/api/v1/admin/templates', { method: 'POST', body })

    toast.success(props.template ? 'Template berhasil diperbarui.' : 'Template baru berhasil dibuat.')
    emit('saved', response.data)
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal menyimpan template.')
    fieldErrors.value = errorFields(error)
  }
  finally {
    saving.value = false
  }
}

function moveGalleryPhoto(index: number, direction: number): void {
  const target = index + direction

  if (target < 0 || target >= form.demoPhotos.gallery.length) {
    return
  }

  const [item] = form.demoPhotos.gallery.splice(index, 1)
  if (item !== undefined) {
    form.demoPhotos.gallery.splice(target, 0, item)
  }
}

function addDemoStory(): void {
  form.demoPhotos.story.push({ year: '', title: '', text: '', photo: '' })
}

function moveDemoStory(index: number, direction: number): void {
  const target = index + direction

  if (target < 0 || target >= form.demoPhotos.story.length) {
    return
  }

  const [item] = form.demoPhotos.story.splice(index, 1)
  if (item !== undefined) {
    form.demoPhotos.story.splice(target, 0, item)
  }
}

function removeDemoStory(index: number): void {
  form.demoPhotos.story.splice(index, 1)
}

function removeGalleryPhoto(index: number): void {
  form.demoPhotos.gallery.splice(index, 1)
}

async function handleGalleryUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''

  if (files.length === 0) {
    return
  }

  galleryUploading.value += files.length
  let uploadedCount = 0
  let compressedCount = 0

  for (const file of files) {
    try {
      const asset = await uploadMedia(file)
      form.demoPhotos.gallery.push(asset.url)
      uploadedCount += 1

      if (asset.mimeType === 'image/webp' && file.type !== 'image/webp') {
        compressedCount += 1
      }
    }
    catch (error) {
      toast.error(getErrorMessage(error, `Gagal mengunggah ${file.name}.`))
    }
    finally {
      galleryUploading.value -= 1
    }
  }

  if (uploadedCount > 0) {
    toast.success(
      compressedCount > 0
        ? `Foto galeri ditambahkan (${compressedCount} foto dikompres ke WebP).`
        : `${uploadedCount} foto galeri ditambahkan.`,
    )
  }
}
</script>
