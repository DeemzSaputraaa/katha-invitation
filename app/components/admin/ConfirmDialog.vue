<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-[80] flex items-end justify-center bg-ink/45 p-4 backdrop-blur-sm sm:items-center" @click.self="!loading && $emit('close')">
        <div class="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" :aria-label="title">
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" :class="danger ? 'bg-rose-50 text-rose-500' : 'bg-brand-soft text-brand'">
              <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 9v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              </svg>
            </span>
            <div class="min-w-0">
              <h3 class="font-serif text-xl font-semibold text-ink">{{ title }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-ink-mute">{{ message }}</p>
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <button type="button" class="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink-soft transition hover:bg-paper disabled:opacity-60" :disabled="loading" @click="$emit('close')">
              Batal
            </button>
            <button
              type="button"
              class="rounded-full px-4 py-2 text-sm font-bold text-white transition disabled:opacity-60"
              :class="danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand hover:bg-brand-deep'"
              :disabled="loading"
              @click="$emit('confirm')"
            >
              {{ loading ? 'Memproses…' : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
  loading?: boolean
}>(), {
  confirmLabel: 'Ya, lanjutkan',
  danger: false,
  loading: false,
})

defineEmits<{ close: [], confirm: [] }>()
</script>
