<template>
  <YusufAnggiTemplate :data="data" :template-name="templateName" :variant="variant" />
</template>

<script setup lang="ts">
import type { InvitationData } from '~/types/invitation'
import YusufAnggiTemplate from './YusufAnggiTemplate.vue'

withDefaults(defineProps<{ data: InvitationData, templateName?: string }>(), {
  templateName: 'Amber Vow',
})

// AMBER VOW — layout Emerald Vow, cokelat keemasan. Gaya di `assets/css/amber-vow.css`.
const variant = {
  themeClass: 'amber-vow',
  deep: '#6B4028',
  cream: '#FAF4EC',
  accent: '#D9BC8C',
  heroBg: '/images/templates/amber-vow/hero-poster.webp',
  heroVideo: '/videos/amber-hero.mp4',
}
</script>
