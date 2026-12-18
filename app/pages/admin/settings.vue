<template>
  <div>
    <div class="mb-6">
      <p class="max-w-2xl text-sm leading-relaxed text-stone-500">
        Informasi akun administrator, ringkasan penyimpanan media, dan tindakan keamanan.
      </p>
    </div>

    <div v-if="errorMessage" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
      {{ errorMessage }}
      <button type="button" class="ml-3 font-bold underline" @click="load">Coba lagi</button>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section class="admin-card p-5 sm:p-6">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Profil administrator</p>
            <h3 class="mt-1 font-serif text-xl font-semibold text-ink">Akun aktif</h3>
          </div>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {{ loaded ? 'Terhubung' : 'Memuat' }}
          </span>
        </div>

        <div v-if="loading" class="mt-5 space-y-3">
          <div class="h-16 animate-pulse rounded-xl bg-stone-100" />
          <div class="h-16 animate-pulse rounded-xl bg-stone-100" />
        </div>

        <div v-else class="mt-5">
          <div class="flex items-center gap-4 rounded-2xl bg-cream/60 p-4">
            <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-leaf text-lg font-bold text-white">{{ initial }}</span>
            <div class="min-w-0">
              <p class="truncate font-serif text-xl font-semibold text-ink">{{ account.name }}</p>
              <p class="truncate text-sm text-stone-500">{{ account.email }}</p>
            </div>
          </div>

          <dl class="mt-4 divide-y divide-stone-100 text-sm">
            <div class="flex items-center justify-between gap-3 py-3">
              <dt class="text-stone-500">Peran</dt>
              <dd class="font-semibold capitalize text-ink">{{ account.role }}</dd>
            </div>
            <div class="flex items-center justify-between gap-3 py-3">
              <dt class="text-stone-500">Verifikasi email</dt>
              <dd>
                <span class="inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset" :class="account.emailVerified ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'">
                  {{ account.emailVerified ? 'Terverifikasi' : 'Belum terverifikasi' }}
                </span>
              </dd>
            </div>
            <div class="flex items-center justify-between gap-3 py-3">
              <dt class="text-stone-500">ID pengguna</dt>
              <dd class="max-w-[220px] truncate font-mono text-[11px] text-stone-500">{{ account.userId || '—' }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="admin-card p-5 sm:p-6">
        <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Penyimpanan</p>
        <h3 class="mt-1 font-serif text-xl font-semibold text-ink">Media library</h3>
        <p class="mt-1 text-xs leading-relaxed text-stone-500">File media disimpan di storage server; database hanya mencatat metadata.</p>

        <div class="mt-5 grid grid-cols-2 gap-3">
          <div class="rounded-xl bg-stone-50 p-3.5">
            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">Aset</p>
            <p class="mt-1.5 font-serif text-2xl font-semibold text-ink">{{ loading ? '—' : media.assets }}</p>
          </div>
          <div class="rounded-xl bg-stone-50 p-3.5">
            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">File</p>
            <p class="mt-1.5 font-serif text-2xl font-semibold text-ink">{{ loading ? '—' : media.files }}</p>
          </div>
          <div class="col-span-2 rounded-xl bg-leaf/5 p-3.5">
            <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">Total ukuran</p>
            <p class="mt-1.5 font-serif text-2xl font-semibold text-leaf">{{ loading ? '—' : formatAdminBytes(media.bytes) }}</p>
          </div>
        </div>

        <NuxtLink to="/admin/media" class="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-deep">
          Buka Media Library
          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
        </NuxtLink>
      </section>

      <section class="admin-card p-5 sm:p-6">
        <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Akses cepat</p>
        <h3 class="mt-1 font-serif text-xl font-semibold text-ink">Pengelolaan konten</h3>
        <div class="mt-4 space-y-2">
          <NuxtLink v-for="link in quickLinks" :key="link.to" :to="link.to" class="flex items-center justify-between gap-3 rounded-xl border border-stone-100 px-3.5 py-3 text-sm font-semibold text-stone-600 transition hover:border-brand/30 hover:bg-cream/50 hover:text-brand">
            {{ link.label }}
            <svg viewBox="0 0 24 24" class="h-4 w-4 text-stone-300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </NuxtLink>
        </div>
      </section>

      <section class="admin-card border-rose-200/80 p-5 sm:p-6">
        <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-500">Keamanan</p>
        <h3 class="mt-1 font-serif text-xl font-semibold text-ink">Akhiri semua sesi</h3>
        <p class="mt-2 text-xs leading-relaxed text-stone-500">
          Mengakhiri seluruh sesi akan mengeluarkan akun ini dari semua perangkat, termasuk sesi yang sedang Anda gunakan. Anda perlu masuk kembali.
        </p>
        <button type="button" class="mt-4 rounded-full border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60" :disabled="loggingOut" @click="confirmLogoutAll = true">
          {{ loggingOut ? 'Mengakhiri…' : 'Akhiri Semua Sesi' }}
        </button>
      </section>
    </div>

    <AdminConfirmDialog
      :open="confirmLogoutAll"
      title="Akhiri semua sesi?"
      message="Seluruh sesi pada semua perangkat akan dicabut dan cookies login dihapus. Anda akan diarahkan kembali ke halaman masuk."
      confirm-label="Akhiri Semua Sesi"
      danger
      :loading="loggingOut"
      @close="confirmLogoutAll = false"
      @confirm="logoutAll"
    />
  </div>
</template>

<script setup lang="ts">
import { formatAdminBytes } from '~/utils/admin-format'

definePageMeta({ layout: 'admin', middleware: 'admin' })

interface SettingsResponse {
  account: {
    userId: string
    name: string
    email: string
    role: string
    emailVerified: boolean
  }
  media: {
    assets: number
    files: number
    bytes: number
  }
}

const { adminFetch, user, csrfToken, sessionLoaded, errorMessage: getErrorMessage } = useAdminApi()
const toast = useAdminToast()

const loading = ref(true)
const loaded = ref(false)
const errorMessage = ref('')
const account = reactive<SettingsResponse['account']>({
  userId: '',
  name: '',
  email: '',
  role: '',
  emailVerified: false,
})
const media = reactive<SettingsResponse['media']>({ assets: 0, files: 0, bytes: 0 })

const confirmLogoutAll = ref(false)
const loggingOut = ref(false)

const initial = computed(() => (account.name || user.value?.name || 'A').trim().charAt(0).toUpperCase())

const quickLinks = [
  { label: 'Manajemen Undangan', to: '/admin/invitations' },
  { label: 'Manajemen Template', to: '/admin/templates' },
  { label: 'Media Library', to: '/admin/media' },
  { label: 'Ucapan Tamu', to: '/admin/rsvps' },
]

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await adminFetch<{ ok: true, data: SettingsResponse }>('/api/v1/admin/settings')
    Object.assign(account, response.data.account)
    Object.assign(media, response.data.media)
    loaded.value = true
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Gagal memuat pengaturan.')
  }
  finally {
    loading.value = false
  }
}

async function logoutAll(): Promise<void> {
  loggingOut.value = true

  try {
    await adminFetch('/api/v1/auth/logout-all', { method: 'POST' })
    user.value = null
    csrfToken.value = null
    sessionLoaded.value = false
    toast.success('Semua sesi berhasil diakhiri.')
    await navigateTo('/login')
  }
  catch (error) {
    toast.error(getErrorMessage(error, 'Gagal mengakhiri sesi.'))
  }
  finally {
    loggingOut.value = false
    confirmLogoutAll.value = false
  }
}

onMounted(load)

useHead({ title: 'Pengaturan' })
</script>
