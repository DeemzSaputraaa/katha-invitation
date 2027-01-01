<template>
  <!-- Bingkai HP berisi tangkapan layar template asli. -->
  <div class="rounded-[13%/6.4%] bg-stone-950 p-[2.2%] shadow-[0_30px_60px_-25px_rgba(43,35,32,0.55)]">
    <img
      :src="`/images/home/${name}.webp`"
      :alt="alt"
      width="468"
      height="960"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      class="block h-auto w-full rounded-[11.5%/5.6%]"
    >
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ name: string, alt?: string, eager?: boolean }>(), { alt: '', eager: false })
</script>
