<template>
  <div>
    <div
      v-if="open"
      class="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden"
      aria-hidden="true"
      @click="$emit('close')"
    />

    <aside
      class="fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-line bg-white transition-transform duration-300 lg:translate-x-0"
      :class="open ? 'translate-x-0' : '-translate-x-full'"
      aria-label="Navigasi admin"
    >
      <div class="flex h-[76px] items-center gap-3 border-b border-line/70 px-6">
        <NuxtLink to="/admin" class="flex items-center gap-2.5" @click="$emit('close')">
          <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand font-serif text-2xl font-semibold italic text-gold shadow-sm shadow-brand/20">
            L
          </span>
          <span class="leading-none">
            <span class="block font-serif text-[22px] font-semibold tracking-tight text-ink">Katha</span>
            <span class="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.24em] text-ink-mute">Admin Studio</span>
          </span>
        </NuxtLink>
        <button
          type="button"
          class="ml-auto rounded-full p-2 text-ink-mute hover:bg-paper-deep hover:text-ink lg:hidden"
          aria-label="Tutup menu"
          @click="$emit('close')"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-5">
        <p class="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-ink-mute/70">Menu utama</p>
        <ul class="space-y-1">
          <li v-for="item in visibleNavItems" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition"
              :class="isActive(item) ? 'bg-brand text-white shadow-sm shadow-brand/20' : 'text-ink-soft hover:bg-paper-deep hover:text-ink'"
              @click="$emit('close')"
            >
              <svg viewBox="0 0 24 24" class="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path :d="item.icon" />
              </svg>
              <span class="truncate">{{ item.label }}</span>
              <span
                v-if="item.badge"
                class="ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold"
                :class="isActive(item) ? 'bg-white/20 text-white' : 'bg-paper-deep text-ink-mute'"
              >{{ item.badge }}</span>
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <div class="border-t border-line/70 p-3">
        <div class="mb-2 rounded-2xl border border-line/70 bg-paper p-3">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-mute/70">Masuk sebagai</p>
          <p class="mt-1 truncate text-sm font-bold text-ink">{{ user?.name ?? 'Admin Katha' }}</p>
          <p class="truncate text-[11px] text-ink-mute">{{ user?.email ?? '—' }}</p>
        </div>
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink-mute transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
          :disabled="loggingOut"
          @click="handleLogout"
        >
          <svg viewBox="0 0 24 24" class="h-[19px] w-[19px]" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
          </svg>
          {{ loggingOut ? 'Keluar…' : 'Logout' }}
        </button>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const route = useRoute()
const { user, logout } = useAdminApi()
const loggingOut = ref(false)

interface NavItem {
  label: string
  to: string
  icon: string
  badge?: string
  superOnly?: boolean
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/admin',
    icon: 'M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z',
  },
  {
    label: 'Manajemen Undangan',
    to: '/admin/invitations',
    icon: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4h8M8 12h8M8 16h5',
  },
  {
    label: 'Pesanan',
    to: '/admin/orders',
    icon: 'M6 8h12l1 12H5L6 8Zm3 0V7a3 3 0 0 1 6 0v1',
  },
  {
    label: 'Ucapan Tamu',
    to: '/admin/rsvps',
    icon: 'M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 20l1.8-5.1A7.5 7.5 0 1 1 20 11.5ZM8.5 10.5h7M8.5 13.5h4',
  },
  {
    label: 'Manajemen Template',
    to: '/admin/templates',
    icon: 'M4 5a1 1 0 0 1 1-1h6v16H5a1 1 0 0 1-1-1V5Zm9-1h6a1 1 0 0 1 1 1v5h-7V4Zm0 8h7v7a1 1 0 0 1-1 1h-6V12Z',
  },
  {
    label: 'Media Library',
    to: '/admin/media',
    icon: 'M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm2 12 4.5-5 3 3.2L17 12l3 5M9 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  },
  {
    label: 'Kelola Admin',
    to: '/admin/staff',
    superOnly: true,
    icon: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-5-6.7',
  },
  {
    label: 'Audit Log',
    to: '/admin/audit-logs',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2M4 5l1.5-1.5M20 5l-1.5-1.5',
    superOnly: true,
  },
  {
    label: 'Pengaturan',
    to: '/admin/settings',
    icon: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8-3.5c0 .5 0 1-.1 1.4l2 1.5-2 3.4-2.4-1a8 8 0 0 1-2.4 1.4l-.4 2.5h-4l-.4-2.5a8 8 0 0 1-2.4-1.4l-2.4 1-2-3.4 2-1.5A9 9 0 0 1 4 12c0-.5 0-1 .1-1.4l-2-1.5 2-3.4 2.4 1A8 8 0 0 1 8.9 5.3L9.3 3h4l.4 2.3a8 8 0 0 1 2.4 1.4l2.4-1 2 3.4-2 1.5c.1.4.1.9.1 1.4Z',
  },
]

const visibleNavItems = computed(() =>
  navItems.filter(item => !item.superOnly || user.value?.role === 'super_admin'),
)

function isActive(item: { to: string }): boolean {
  if (item.to === '/admin') {
    return route.path === '/admin'
  }

  return route.path.startsWith(item.to)
}

async function handleLogout(): Promise<void> {
  loggingOut.value = true
  await logout()
  await navigateTo('/login')
}
</script>
