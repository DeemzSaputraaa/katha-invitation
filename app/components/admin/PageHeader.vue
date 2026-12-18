<template>
  <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <div v-if="eyebrow" class="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-deep">{{ eyebrow }}</div>
      <h2 class="font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">{{ title }}</h2>
      <p v-if="description" class="mt-2 max-w-2xl text-sm leading-relaxed text-ink-mute">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  eyebrow?: string
}>()
</script>
