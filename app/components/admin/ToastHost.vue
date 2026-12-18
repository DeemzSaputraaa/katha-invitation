<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed inset-x-4 bottom-4 z-[90] flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6">
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="translate-y-1 opacity-0"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-4 shadow-xl shadow-stone-900/10"
          :class="toast.type === 'error' ? 'border-rose-200' : toast.type === 'info' ? 'border-sky-200' : 'border-emerald-200'"
          role="status"
        >
          <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full" :class="toast.type === 'error' ? 'bg-rose-50 text-rose-500' : toast.type === 'info' ? 'bg-sky-50 text-sky-500' : 'bg-emerald-50 text-emerald-600'">
            <svg v-if="toast.type === 'error'" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            <svg v-else-if="toast.type === 'info'" viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 11v5m0-8h.01" /></svg>
            <svg v-else viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6" /></svg>
          </span>
          <p class="min-w-0 flex-1 text-sm font-medium leading-relaxed text-stone-700">{{ toast.message }}</p>
          <button type="button" class="rounded p-0.5 text-stone-400 hover:text-stone-700" aria-label="Tutup notifikasi" @click="remove(toast.id)">
            <svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const { toasts, remove } = useAdminToast()
</script>
