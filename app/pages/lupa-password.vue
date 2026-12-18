<script setup lang="ts">
/**
 * Halaman permintaan tautan reset password.
 *
 * Endpoint `forgot-password` selalu membalas 202 dengan pesan generik
 * (anti-enumeration), jadi halaman ini juga tidak pernah mengungkap apakah
 * email terdaftar atau tidak — pesan sukses ditampilkan untuk semua input yang
 * formatnya valid.
 */
useHead({ title: 'Lupa Password — Katha' })

interface ApiEnvelope<T> {
  ok: boolean
  data: T
  meta?: Record<string, unknown>
}

const email = ref('')
const submitting = ref(false)
const submitted = ref(false)
const errorMessage = ref('')

const canSubmit = computed(() => email.value.trim().length > 0 && !submitting.value)

async function handleSubmit() {
  if (!canSubmit.value) {
    return
  }

  submitting.value = true
  errorMessage.value = ''

  try {
    await $fetch<ApiEnvelope<{ accepted: boolean }>>('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: { email: email.value.trim() },
    })

    submitted.value = true
  }
  catch (error) {
    const apiError = error as { data?: { error?: { message?: string } } }
    errorMessage.value = apiError.data?.error?.message
      ?? 'Permintaan tidak dapat diproses. Silakan coba lagi.'
  }
  finally {
    submitting.value = false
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

      <p class="mt-8 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">Pemulihan akun</p>
      <h1 class="mt-2 font-serif text-[30px] font-semibold leading-tight text-ink">Lupa password?</h1>

      <template v-if="submitted">
        <p class="mt-6 rounded-xl border border-leaf/30 bg-leaf-soft px-4 py-3 text-sm leading-relaxed text-leaf-deep">
          Jika email tersebut terdaftar, kami telah mengirim tautan untuk membuat password baru.
          Periksa kotak masuk dan folder spam Anda.
        </p>
        <NuxtLink
          to="/login"
          class="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
        >
          Kembali ke halaman masuk
        </NuxtLink>
      </template>

      <form v-else class="mt-6 space-y-4" @submit.prevent="handleSubmit">
        <p class="text-sm leading-relaxed text-ink-mute">
          Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat password baru.
        </p>

        <div>
          <label for="email" class="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">Email</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="username"
            required
            class="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-mute/60 focus:border-brand focus:ring-4 focus:ring-brand/10"
            placeholder="nama@email.com"
          >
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
          {{ submitting ? 'Mengirim…' : 'Kirim tautan reset' }}
        </button>

        <p class="text-center text-xs text-ink-mute">
          <NuxtLink to="/login" class="font-semibold text-brand transition hover:text-brand-deep">
            Kembali ke halaman masuk
          </NuxtLink>
        </p>
      </form>
    </div>
  </div>
</template>
