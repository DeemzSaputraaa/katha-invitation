<template>
  <div>
    <SectionsHeroSection />
    <SectionsTrustSection />
    <SectionsTemplateSection preview />
    <SectionsFeaturesSection />
    <SectionsHowItWorksSection />
    <SectionsPricingSection />
    <SectionsFaqSection />
    <SectionsFinalCtaSection />
  </div>
</template>

<script setup lang="ts">
import { siteConfig } from '~/data/site'
import { faqs } from '~/data/faq'
import { templates } from '~/data/templates'

const pageUrl = `${siteConfig.url}/`

/**
 * Data terstruktur agar mesin pencari & asisten AI bisa membaca siapa Katha,
 * apa yang ditawarkan, dan pertanyaan yang sering ditanyakan — bukan hanya
 * dari teks halaman.
 */
const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${siteConfig.url}/#katha`,
    name: siteConfig.brand,
    description: siteConfig.description,
    url: pageUrl,
    image: `${siteConfig.url}/og-cover.png`,
    logo: `${siteConfig.url}/favicon.svg`,
    telephone: `+${siteConfig.whatsapp}`,
    email: siteConfig.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Yogyakarta',
      addressCountry: 'ID',
    },
    areaServed: { '@type': 'Country', name: 'Indonesia' },
    sameAs: [siteConfig.instagram],
    openingHours: 'Mo-Sa 09:00-17:00',
    makesOffer: templates.map(template => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: `Undangan digital ${template.name}`,
        description: template.description,
      },
      price: template.price,
      priceCurrency: 'IDR',
      url: `${siteConfig.url}/${template.slug}`,
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  },
]

useHead({
  title: `${siteConfig.brand} — ${siteConfig.tagline}`,
  link: [{ rel: 'canonical', href: pageUrl }],
  script: structuredData.map(data => ({
    type: 'application/ld+json',
    textContent: JSON.stringify(data),
  })),
})
useSeoMeta({
  description: siteConfig.description,
  ogTitle: `${siteConfig.brand} — ${siteConfig.tagline}`,
  ogDescription: siteConfig.description,
  ogUrl: pageUrl,
})
</script>
