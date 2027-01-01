<template>
  <div class="bg-paper pt-16">
    <SectionsTemplateSection heading-tag="h1" />
  </div>
</template>

<script setup lang="ts">
import { siteConfig } from '~/data/site'
import { demoPath, catalogTemplates as templates } from '~/data/templates'

const pageUrl = `${siteConfig.url}/katalog`
const description = 'Jelajahi desain undangan digital Katha dan buka demo setiap template sebelum memilih.'

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: `Katalog Template | ${siteConfig.brand}`,
  description,
  url: pageUrl,
  isPartOf: {
    '@type': 'WebSite',
    name: siteConfig.brand,
    url: `${siteConfig.url}/`,
  },
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: templates.length,
    itemListElement: templates.map((template, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteConfig.url}${demoPath(template.slug)}`,
      name: `Undangan digital ${template.name}`,
      description: template.description,
    })),
  },
}

useHead({
  title: 'Katalog Template',
  link: [{ rel: 'canonical', href: pageUrl }],
  script: [{
    type: 'application/ld+json',
    textContent: JSON.stringify(structuredData),
  }],
})
useSeoMeta({
  title: `Katalog Template | ${siteConfig.brand}`,
  description,
  ogTitle: `Katalog Template | ${siteConfig.brand}`,
  ogDescription: description,
  ogUrl: pageUrl,
})
</script>
