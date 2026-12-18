<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-paper px-4 py-10">
    <div class="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-gold/30 blur-3xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-brand/10 blur-3xl" aria-hidden="true" />

    <div class="relative grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-line bg-white shadow-2xl shadow-ink/10 md:grid-cols-[1.05fr_1fr]">
      <div class="relative hidden flex-col justify-between overflow-hidden bg-brand p-9 text-white md:flex">
        <div class="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
        <div class="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-gold/10 blur-2xl" aria-hidden="true" />

        <NuxtLink to="/" class="relative flex items-center gap-3">
          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-gold font-serif text-2xl font-semibold italic text-brand">L</span>
          <span class="leading-none">
            <span class="block font-serif text-2xl font-semibold">Katha</span>
            <span class="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-white/50">Undangan Digital</span>
          </span>
        </NuxtLink>

        <div class="relative">
          <p class="text-[10px] font-bold uppercase tracking-[0.24em] text-gold">Admin Studio</p>
          <h1 class="mt-4 font-serif text-5xl font-medium leading-[1.05]">
            Kelola setiap <span class="italic text-gold">cerita</span> dengan tenang.
          </h1>
          <p class="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
            Satu tempat untuk template, undangan pelanggan, media, dan publikasi.
          </p>
        </div>

        <p class="relative text-[11px] text-white/40">© {{ new Date().getFullYear() }} Katha. Dirancang dengan teliti di Indonesia.</p>
      </div>

      <div class="p-7 sm:p-10">
        <div class="mb-8 md:hidden">
          <NuxtLink to="/" class="inline-flex items-center gap-2.5">
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand font-serif text-xl font-semibold italic text-gold">L</span>
            <span class="font-serif text-xl font-semibold text-ink">Katha Admin</span>
          </NuxtLink>
        </div>

        <p class="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">Masuk ke dashboard</p>
        <h2 class="mt-2 font-serif text-[32px] font-semibold leading-tight text-ink">Selamat datang kembali</h2>
        <p class="mt-2 text-sm leading-relaxed text-ink-mute">Gunakan akun administrator Katha untuk melanjutkan.</p>

        <form class="mt-7 space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label for="email" class="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">Email</label>
            <input
              id="email"
              v-model="email"
              type="email"
              autocomplete="username"
              required
              class="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-mute/60 focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="admin@Katha.id"
            >
          </div>
          <div>
            <label for="password" class="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">Password</label>
            <input
              id="password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              required
              class="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-mute/60 focus:border-brand focus:ring-4 focus:ring-brand/10"
              placeholder="••••••••"
            >
          </div>

          <p v-if="errorMessage" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium leading-relaxed text-rose-600" role="alert">
            {{ errorMessage }}
          </p>

          <button
            type="submit"
            class="flex w-full items-center justify-center gap-2 rounded-full bg-brand px-5 py-3.5 text-[14px] font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-deep disabled:opacity-60"
            :disabled="loading"
          >
            <svg v-if="loading" class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z" />
            </svg>
            {{ loading ? 'Memeriksa…' : 'Masuk ke Dashboard' }}
          </button>

          <p class="text-center text-xs text-ink-mute">
            <NuxtLink to="/lupa-password" class="font-semibold text-brand transition hover:text-brand-deep">
              Lupa password?
            </NuxtLink>
          </p>
        </form>

        <NuxtLink to="/" class="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-mute transition hover:text-brand">
          <svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7-7-7 7 7 7" /></svg>
          Kembali ke situs Katha
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { landingFontLinkTags } from '~/utils/invitation-fonts'

definePageMeta({ layout: false })

const route = useRoute()
const { login, logout, loadSession, errorMessage: getErrorMessage } = useAdminApi()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  // Middleware admin sudah memuat session sebelum redirect ke halaman ini,
  // jadi pakai cache agar tidak memicu request /auth/session kedua (401).
  const session = await loadSession()

  if (isStaffRole(session?.role)) {
    await navigateTo(resolveRedirect())
  }
})

function isStaffRole(role: string | undefined): boolean {
  return role === 'admin' || role === 'super_admin'
}

function resolveRedirect(): string {
  const redirect = String(route.query.redirect ?? '')
  return redirect.startsWith('/admin') ? redirect : '/admin'
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = ''
  loading.value = true

  try {
    const session = await login(email.value, password.value)

    if (!isStaffRole(session.role)) {
      await logout()
      errorMessage.value = 'Akun ini bukan administrator. Gunakan akun admin Katha.'
      return
    }

    await navigateTo(resolveRedirect())
  }
  catch (error) {
    errorMessage.value = getErrorMessage(error, 'Email atau password salah.')
  }
  finally {
    loading.value = false
  }
}

useHead({
  title: 'Login Admin',
  link: landingFontLinkTags(),
  meta: [{ name: 'robots', content: 'noindex,nofollow' }],
})
</script>
