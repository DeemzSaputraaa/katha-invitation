<template>
  <header class="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
    <div class="flex h-[76px] items-center gap-3 px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        class="rounded-xl border border-line bg-white p-2.5 text-ink-mute shadow-sm transition hover:text-ink lg:hidden"
        aria-label="Buka menu admin"
        @click="$emit('toggle-sidebar')"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div class="min-w-0">
        <p class="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">Katha Admin</p>
        <h1 class="truncate font-serif text-xl font-semibold leading-tight text-ink sm:text-[22px]">{{ pageTitle }}</h1>
      </div>

      <div class="ml-auto flex items-center gap-2 sm:gap-3">
        <NuxtLink
          to="/admin/invitations/new"
          class="hidden items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-brand/20 transition hover:bg-brand-deep sm:inline-flex"
        >
          <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Undangan Baru
        </NuxtLink>

        <div class="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3 shadow-sm">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-leaf-soft text-xs font-bold text-leaf">
            {{ initial }}
          </span>
          <span class="hidden leading-tight sm:block">
            <span class="block max-w-[150px] truncate text-xs font-bold text-ink">{{ user?.name ?? 'Admin' }}</span>
            <span class="block text-[10px] text-ink-mute">Administrator</span>
          </span>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
defineEmits<{ 'toggle-sidebar': [] }>()

const route = useRoute()
const { user } = useAdminApi()

const initial = computed(() => (user.value?.name || 'A').trim().charAt(0).toUpperCase())

const pageTitle = computed(() => {
  const path = route.path

  if (path === '/admin') return 'Dashboard'
  if (path === '/admin/invitations') return 'Manajemen Undangan'
  if (path === '/admin/invitations/new') return 'Buat Undangan Baru'
  if (/^\/admin\/invitations\/[^/]+\/preview$/.test(path)) return 'Preview Undangan'
  if (/^\/admin\/invitations\/[^/]+$/.test(path)) return 'Editor Undangan'
  if (path === '/admin/orders') return 'Pesanan'
  if (path === '/admin/rsvps') return 'Ucapan Tamu'
  if (path === '/admin/templates') return 'Manajemen Template'
  if (path === '/admin/media') return 'Media Library'
  if (path === '/admin/staff') return 'Kelola Admin'
  if (path === '/admin/audit-logs') return 'Audit Log'
  if (path === '/admin/settings') return 'Pengaturan'
  return 'Admin'
})
</script>
