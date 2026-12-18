<script setup lang="ts">
/**
 * Halaman verifikasi email.
 *
 * Token dibaca dari query `?token=` lalu dikirim ke API lewat POST (bukan GET),
 * sehingga token tidak tersimpan di access log maupun riwayat server. Setelah
 * token terbaca, URL dibersihkan dengan `history.replaceState` agar token tidak
 * tertinggal di address bar atau riwayat browser.
 */
useHead({ title: 'Verifikasi Email — Katha' })

const route = useRoute()

/** Bentuk respons API standar (sama dengan composable lain). */
interface ApiEnvelope<T> {
  ok: boolean
  data: T
  meta?: Record<string, unknown>
}

type PageState = 'idle' | 'loading' | 'success' | 'error'

const state = ref<PageState>('idle')
const message = ref('')
const canLogin = ref(false)
const alreadyVerified = ref(false)

const token = computed(() => {
  const value = route.query.token
  return typeof value === 'string' ? value : ''
})

async function verify() {
  if (!token.value) {
    state.value = 'error'
    message.value = 'Tautan verifikasi tidak lengkap. Silakan minta tautan baru dari halaman masuk.'
    return
  }

  state.value = 'loading'

  try {
    const response = await $fetch<ApiEnvelope<{
      verified: boolean
      alreadyVerified: boolean
    }>>('/api/v1/auth/verify-email', {
      method: 'POST',
      body: { token: token.value },
    })

    alreadyVerified.value = Boolean(response.data?.alreadyVerified)
    canLogin.value = true
    state.value = 'success'
    message.value = alreadyVerified.value
      ? 'Email Anda sudah terverifikasi sebelumnya. Silakan masuk.'
      : 'Email berhasil diverifikasi. Akun Anda sudah aktif.'

    // Bersihkan token dari address bar tanpa memuat ulang halaman.
    if (import.meta.client) {
      window.history.replaceState({}, '', '/verifikasi-email')
    }
  }
  catch (error) {
    const apiError = error as { data?: { error?: { message?: string } } }
    state.value = 'error'
    message.value = apiError.data?.error?.message
      ?? 'Tautan verifikasi tidak dapat diproses. Silakan minta tautan baru.'
  }
}

onMounted(() => {
  void verify()
})
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-paper px-4 py-10">
    <div class="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-gold/30 blur-3xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-brand/10 blur-3xl" aria-hidden="true" />

    <div class="relative w-full max-w-md overflow-hidden rounded-[28px] border border-line bg-white p-8 shadow-2xl shadow-ink/10 sm:p-10">
      <NuxtLink to="/" class="inline-flex items-center gap-3">
        <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand font-serif text-2xl font-semibold italic text-gold">L</span>
        <span class="leading-none">
          <span class="block font-serif text-2xl font-semibold text-ink">Katha</span>
          <span class="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-ink-mute">Undangan Digital</span>
        </span>
      </NuxtLink>

      <p class="mt-8 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">Verifikasi akun</p>
      <h1 class="mt-2 font-serif text-[30px] font-semibold leading-tight text-ink">
        {{ state === 'success' ? 'Email terverifikasi' : 'Konfirmasi email' }}
      </h1>

      <div class="mt-6" aria-live="polite">
        <p v-if="state === 'loading'" class="text-sm leading-relaxed text-ink-mute">
          Memverifikasi tautan Anda…
        </p>

        <p
          v-else-if="state === 'success'"
          class="rounded-xl border border-leaf/30 bg-leaf-soft px-4 py-3 text-sm leading-relaxed text-leaf-deep"
        >
          {{ message }}
        </p>

        <p
          v-else-if="state === 'error'"
          class="rounded-xl border border-gold-deep/30 bg-gold-soft px-4 py-3 text-sm leading-relaxed text-gold-deep"
        >
          {{ message }}
        </p>
      </div>

      <NuxtLink
        v-if="canLogin"
        to="/login"
        class="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
      >
        Masuk ke akun
      </NuxtLink>

      <NuxtLink
        v-else-if="state === 'error'"
        to="/login"
        class="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-line px-5 py-3 text-sm font-semibold text-ink transition hover:border-brand/40 hover:text-brand"
      >
        Kembali ke halaman masuk
      </NuxtLink>
    </div>
  </div>
</template>
