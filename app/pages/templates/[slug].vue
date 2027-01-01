<template>
  <div />
</template>

<script setup lang="ts">
import { demoPath, getTemplateBySlug, resolveDemoSlug } from '~/data/templates'

const route = useRoute()
const slug = resolveDemoSlug(String(route.params.slug ?? ''))

if (!getTemplateBySlug(slug)) {
  throw createError({ statusCode: 404, statusMessage: 'Template tidak ditemukan' })
}

await navigateTo({ path: demoPath(slug), query: route.query, hash: route.hash }, { redirectCode: 301 })
</script>
