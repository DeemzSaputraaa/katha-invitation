<template>
  <div class="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(32,33,43,0.04)]">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-mute">{{ label }}</p>
        <p class="admin-figure mt-3 font-serif text-3xl font-semibold leading-none text-ink">{{ loading ? '—' : value }}</p>
        <p v-if="hint" class="mt-2 text-xs leading-relaxed text-ink-mute">{{ hint }}</p>
      </div>
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" :class="iconClass">
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path :d="icon" />
        </svg>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  value: string | number
  hint?: string
  icon?: string
  tone?: 'brand' | 'leaf' | 'amber' | 'rose' | 'stone'
  loading?: boolean
}>(), {
  hint: '',
  icon: 'M4 19V5m0 14h16M8 15l3-4 3 2 4-6',
  tone: 'brand',
  loading: false,
})

const iconClass = computed(() => {
  return props.tone === 'leaf'
    ? 'bg-leaf-soft text-leaf'
    : props.tone === 'amber'
      ? 'bg-gold-soft text-gold-deep'
      : props.tone === 'rose'
        ? 'bg-rose-50 text-rose-500'
        : props.tone === 'stone'
          ? 'bg-paper-deep text-ink-mute'
          : 'bg-brand-soft text-brand'
})
</script>
