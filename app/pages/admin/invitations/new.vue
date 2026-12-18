<template>
  <div class="mx-auto max-w-4xl">
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Pilih template aktif dan tentukan identitas undangan. Seluruh konten dapat diisi pada editor berikutnya.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/admin/invitations" class="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 shadow-sm transition hover:bg-stone-50">
          Kembali
        </NuxtLink>
      </div>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{{ errorMessage }}</div>

    <div v-if="loadingTemplates" class="grid gap-4 sm:grid-cols-2">
      <div v-for="i in 2" :key="i" class="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-stone-200" />
    </div>

    <div v-else-if="templates.length === 0" class="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
      <h3 class="font-serif text-xl font-semibold text-ink">Belum ada template aktif</h3>
      <p class="mt-1 text-sm text-stone-500">Aktifkan atau tambahkan template terlebih dahulu.</p>
      <NuxtLink to="/admin/templates" class="mt-5 inline-flex rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white">Kelola Template</NuxtLink>
    </div>

    <form v-else class="grid gap-5 lg:grid-cols-[1.25fr_1fr]" @submit.prevent="submit">
      <section class="space-y-5 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Judul undangan</label>
          <input v-model="title" required maxlength="180" class="admin-input" placeholder="Budi & Sinta" @input="handleTitleInput">
          <p class="mt-1 text-[10px] text-stone-400">Dipakai untuk identifikasi di dashboard, bukan konten undangan.</p>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Slug / URL undangan</label>
          <div class="flex overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-brand">
            <span class="flex items-center border-r border-stone-200 bg-stone-50 px-3 text-xs text-stone-400">Katha.web.id/</span>
            <input v-model="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="120" class="min-w-0 flex-1 border-0 px-3 py-3 text-sm outline-none" placeholder="budi-sinta" @input="slugTouched = true">
          </div>
          <p class="mt-1 text-[10px] text-stone-400">Huruf kecil, angka, dan tanda hubung. Tidak boleh sama dengan undangan lain.</p>
        </div>

        <div>
          <label class="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Template</label>
          <div class="grid gap-2 sm:grid-cols-2">
            <button
              v-for="template in templates"
              :key="template.id"
              type="button"
              class="flex items-center gap-3 rounded-xl border p-2.5 text-left transition"
              :class="selectedTemplateId === template.id ? 'border-brand bg-brand-soft/40 ring-2 ring-brand/15' : 'border-stone-200 hover:border-stone-300'"
              @click="selectedTemplateId = template.id"
            >
              <img v-if="template.previewImage" :src="template.previewImage" :alt="template.name" class="h-12 w-12 shrink-0 rounded-lg object-cover">
              <span v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-400">K</span>
              <span class="min-w-0">
                <span class="block truncate text-sm font-bold text-ink">{{ template.name }}</span>
                <span class="block truncate text-[10px] text-stone-400">{{ template.category }} · {{ template.component }}</span>
              </span>
            </button>
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-stone-500">Tanggal kedaluwarsa (opsional)</label>
          <input v-model="expiresAt" type="date" class="admin-input">
          <p class="mt-1 text-[10px] text-stone-400">Kosongkan jika undangan tidak memiliki masa berlaku.</p>
        </div>

        <button type="submit" class="w-full rounded-full bg-brand px-5 py-3 text-sm font-bold text-white shadow-md shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60" :disabled="saving">
          {{ saving ? 'Membuat undangan…' : 'Buat & Lanjut ke Editor' }}
        </button>
      </section>

      <aside class="space-y-4">
        <div class="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
          <div class="aspect-[16/10] bg-stone-100">
            <img v-if="selectedTemplate?.previewImage" :src="selectedTemplate.previewImage" :alt="selectedTemplate.name" class="h-full w-full object-cover">
          </div>
          <div class="p-4">
            <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">Template terpilih</p>
            <h3 class="mt-1 font-serif text-xl font-semibold text-ink">{{ selectedTemplate?.name ?? 'Pilih template' }}</h3>
            <p class="mt-1 text-xs leading-relaxed text-stone-500">{{ selectedTemplate?.description }}</p>
          </div>
        </div>

        <div class="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Yang terjadi setelah ini</p>
          <ol class="mt-3 space-y-2.5 text-xs text-stone-600">
            <li class="flex gap-2.5"><span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cream text-[10px] font-bold text-brand">1</span> Isi data mempelai, acara, cerita, dan hadiah.</li>
            <li class="flex gap-2.5"><span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cream text-[10px] font-bold text-brand">2</span> Unggah foto galeri dan video.</li>
            <li class="flex gap-2.5"><span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cream text-[10px] font-bold text-brand">3</span> Simpan draft, pratinjau, lalu publikasikan.</li>
          </ol>
        </div>
      </aside>
    </form>
  </div>
</template>

<script setup lang="ts">
import type { AdminInvitationDetail, AdminTemplate } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { adminFetch, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const templates = ref<AdminTemplate[]>([])
const loadingTemplates = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const title = ref('')
const slug = ref('')
const selectedTemplateId = ref('')
const expiresAt = ref('')
const slugTouched = ref(false)

const selectedTemplate = computed(() => templates.value.find(template => template.id === selectedTemplateId.value) ?? null)

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function handleTitleInput(): void {
  if (!slugTouched.value) {
    slug.value = slugify(title.value)
  }
}

async function loadTemplates(): Promise<void> {
  loadingTemplates.value = true

  try {
    const response = await adminFetch<{ ok: true, data: { items: AdminTemplate[] } }>('/api/v1/admin/templates')
    templates.value = response.data.items.filter(template => template.isActive)
    selectedTemplateId.value = templates.value[0]?.id ?? ''
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat template.')
  }
  finally {
    loadingTemplates.value = false
  }
}

async function submit(): Promise<void> {
  if (!selectedTemplateId.value) {
    errorMessage.value = 'Pilih template terlebih dahulu.'
    return
  }

  errorMessage.value = ''
  saving.value = true

  try {
    const response = await adminFetch<{ ok: true, data: AdminInvitationDetail }>('/api/v1/admin/invitations', {
      method: 'POST',
      body: {
        title: title.value.trim(),
        slug: slugify(slug.value),
        templateId: selectedTemplateId.value,
        expiresAt: expiresAt.value || null,
      },
    })

    toast.success('Undangan berhasil dibuat. Lengkapi kontennya sekarang.')
    await navigateTo(`/admin/invitations/${response.data.id}`)
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal membuat undangan.')
  }
  finally {
    saving.value = false
  }
}

onMounted(loadTemplates)

useHead({ title: 'Buat Undangan Baru' })
</script>
