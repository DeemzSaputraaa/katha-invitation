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

            <AdminMediaField v-model="form.previewImage" label="Thumbnail template" kind="image" hint="Gunakan gambar potret/landscape yang mewakili desain." />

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
import { ADMIN_TEMPLATE_CATEGORIES, ADMIN_TEMPLATE_COMPONENTS } from '~/data/admin'

const props = defineProps<{
  open: boolean
  template: AdminTemplate | null
}>()

const emit = defineEmits<{ close: [], saved: [template: AdminTemplate] }>()

const { adminFetch, errorMessage: getErrorMessage, errorFields } = useAdminApi()
const toast = useAdminToast()

const form = reactive({
  name: '',
  slug: '',
  component: 'aurelia',
  category: 'Elegant',
  price: 99000,
  description: '',
  previewImage: '',
  isActive: true,
  sortOrder: 0,
})

const saving = ref(false)
const errorMessage = ref('')
const fieldErrors = ref<Array<{ path: string, message: string }>>([])
const isEdit = computed(() => Boolean(props.template))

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
      price: props.template.price,
      description: props.template.description,
      previewImage: props.template.previewImage,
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
      price: 99000,
      description: '',
      previewImage: '',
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
    price: Number(form.price) || 0,
    description: form.description.trim(),
    previewImage: form.previewImage.trim(),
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
</script>
