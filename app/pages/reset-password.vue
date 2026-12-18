<script setup lang="ts">
/**
 * Halaman reset password.
 *
 * Alur:
 * 1. Token dibaca dari `?token=` (dikirim lewat email).
 * 2. Pengguna mengisi password baru + konfirmasi.
 * 3. Token dikirim lewat POST di body, bukan query, agar tidak tersimpan di log.
 * 4. Setelah berhasil, token dihapus dari address bar dan pengguna diarahkan
 *    ke halaman masuk. Semua session lama sudah dicabut oleh server.
 *
 * Halaman ini tidak memerlukan session: pengguna yang lupa password justru
 * belum bisa login.
 */
useHead({ title: 'Atur Ulang Password — Katha' })

const route = useRoute()

interface ApiEnvelope<T> {
  ok: boolean
  data: T
  meta?: Record<string, unknown>
}

type PageState = 'form' | 'submitting' | 'success'

const state = ref<PageState>('form')
const password = ref('')
const passwordConfirm = ref('')
const errorMessage = ref('')

const token = computed(() => {
  const value = route.query.token
  return typeof value === 'string' ? value : ''
})

const tokenMissing = computed(() => token.value.length === 0)
const tooShort = computed(() => password.value.length > 0 && password.value.length < 8)
const mismatch = computed(
  () => passwordConfirm.value.length > 0 && password.value !== passwordConfirm.value,
)
const canSubmit = computed(
  () => !tokenMissing.value
    && password.value.length >= 8
    && password.value === passwordConfirm.value
    && state.value === 'form',
)

async function handleSubmit() {
  if (!canSubmit.value) {
    return
  }

  state.value = 'submitting'
  errorMessage.value = ''

  try {
    await $fetch<ApiEnvelope<{ reset: boolean }>>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: {
        token: token.value,
        password: password.value,
        passwordConfirm: passwordConfirm.value,
      },
    })

    // Jangan simpan password di memori lebih lama dari perlu.
    password.value = ''
    passwordConfirm.value = ''
    state.value = 'success'

    if (import.meta.client) {
      window.history.replaceState({}, '', '/reset-password')
    }
  }
  catch (error) {
    const apiError = error as {
      data?: { error?: { message?: string, fields?: Array<{ message: string }> } }
    }

    state.value = 'form'
    errorMessage.value = apiError.data?.error?.fields?.[0]?.message
      ?? apiError.data?.error?.message
      ?? 'Password tidak dapat diubah. Silakan minta tautan baru.'
  }
}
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

      <p class="mt-8 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">Keamanan akun</p>
      <h1 class="mt-2 font-serif text-[30px] font-semibold leading-tight text-ink">
        {{ state === 'success' ? 'Password diperbarui' : 'Buat password baru' }}
      </h1>

      <!-- Tautan tidak lengkap -->
      <div v-if="tokenMissing" class="mt-6">
        <p class="rounded-xl border border-gold-deep/30 bg-gold-soft px-4 py-3 text-sm leading-relaxed text-gold-deep">
          Tautan reset password tidak lengkap. Silakan minta tautan baru dari halaman masuk.
        </p>
        <NuxtLink
          to="/login"
          class="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-line px-5 py-3 text-sm font-semibold text-ink transition hover:border-brand/40 hover:text-brand"
        >
          Kembali ke halaman masuk
        </NuxtLink>
      </div>

      <!-- Berhasil -->
      <div v-else-if="state === 'success'" class="mt-6">
        <p class="rounded-xl border border-leaf/30 bg-leaf-soft px-4 py-3 text-sm leading-relaxed text-leaf-deep">
          Password berhasil diubah dan seluruh sesi lama telah diakhiri. Silakan masuk dengan password baru Anda.
        </p>
        <NuxtLink
          to="/login"
          class="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
        >
          Masuk ke akun
        </NuxtLink>
      </div>

      <!-- Form -->
      <form v-else class="mt-6 space-y-4" @submit.prevent="handleSubmit">
        <p class="text-sm leading-relaxed text-ink-mute">
          Masukkan password baru untuk akun Katha Anda. Minimal 8 karakter.
        </p>

        <div>
          <label for="password" class="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">Password baru</label>
          <input
            id="password"
            v-model="password"
            type="password"
            autocomplete="new-password"
            required
            minlength="8"
            maxlength="128"
            class="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-mute/60 focus:border-brand focus:ring-4 focus:ring-brand/10"
            placeholder="Minimal 8 karakter"
          >
          <p v-if="tooShort" class="mt-1.5 text-xs text-gold-deep">Password minimal 8 karakter.</p>
        </div>

        <div>
          <label for="password-confirm" class="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">Ulangi password</label>
          <input
            id="password-confirm"
            v-model="passwordConfirm"
            type="password"
            autocomplete="new-password"
            required
            maxlength="128"
            class="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-mute/60 focus:border-brand focus:ring-4 focus:ring-brand/10"
            placeholder="Ketik ulang password"
          >
          <p v-if="mismatch" class="mt-1.5 text-xs text-gold-deep">Konfirmasi password tidak sama.</p>
        </div>

        <p
          v-if="errorMessage"
          class="rounded-xl border border-gold-deep/30 bg-gold-soft px-4 py-3 text-sm leading-relaxed text-gold-deep"
          aria-live="polite"
        >
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          :disabled="!canSubmit"
          class="inline-flex w-full items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ state === 'submitting' ? 'Menyimpan…' : 'Simpan password baru' }}
        </button>
      </form>
    </div>
  </div>
</template>
