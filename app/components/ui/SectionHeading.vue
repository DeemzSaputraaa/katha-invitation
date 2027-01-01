<template>
  <div v-reveal :class="align === 'left' ? 'max-w-2xl text-left' : 'mx-auto max-w-2xl text-center'">
    <p
      v-if="eyebrow"
      :class="[
        'inline-flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.26em] text-brand',
        align === 'left' ? '' : 'justify-center',
      ]"
    >
      <span class="h-px w-7 bg-gold-deep" aria-hidden="true" />
      {{ eyebrow }}
    </p>
    <component
      :is="tag ?? 'h2'"
      :id="id"
      class="text-balance font-serif text-[30px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[44px]"
      :class="eyebrow ? 'mt-4' : ''"
    >
      {{ title }}
    </component>
    <p
      v-if="subtitle"
      :class="[
        'mt-4 text-pretty text-[15px] leading-relaxed text-ink-soft sm:text-[16px]',
        align === 'left' ? 'max-w-xl' : 'mx-auto max-w-xl',
      ]"
    >
      {{ subtitle }}
    </p>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  tag?: 'h1' | 'h2'
  id?: string
  eyebrow?: string
  title: string
  subtitle?: string
  align?: 'center' | 'left'
}>(), {
  tag: 'h2',
  align: 'center',
  id: undefined,
  eyebrow: undefined,
  subtitle: undefined,
})
</script>
