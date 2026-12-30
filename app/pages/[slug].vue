<template>
  <div class="min-h-screen bg-white">
    <!-- Renderer undangan: Template (design) + Data (konten).
      Urutan sumber data:
      1. Data statis di `app/data/invitations.ts` (demo katalog + undangan contoh).
      2. API publik (`/api/v1/public/invitations/:slug`) untuk undangan yang
         dikelola lewat dashboard admin. -->
    <component :is="TemplateComponent" :data="invitationData" :template-name="templateName" />
  </div>
</template>

<script setup lang="ts">
import { getInvitation } from '~/data/invitations'
import { isDemoInvitationSlug } from '~/data/demo'
import { templates, getTemplateBySlug } from '~/data/templates'
import { resolveTemplateComponent } from '~/components/invitation/templates/registry'
import { contentToInvitationData } from '~/utils/invitation-mapping'
import { applyTemplateDemoPhotos } from '~/utils/template-demo'
import { setPreviewMode } from '~/utils/static-invitation'
import { fontLinkTags, templateFontUrls } from '~/utils/invitation-fonts'
import { siteConfig } from '~/data/site'
import type { AdminInvitationContent } from '~/types/admin'
import type { InvitationData, TemplateDemoPhotos } from '~/types/invitation'

definePageMeta({
  // Undangan fullscreen: tanpa navbar/footer landing, karena template punya
  // footer brand sendiri dan cover menutup seluruh viewport.
  layout: false,
  // Pastikan setup dijalankan ulang saat berpindah antar slug.
  key: route => String(route.params.slug ?? ''),
})

interface PublicInvitationPayload {
  slug: string
  title: string
  template: {
    slug: string
    name: string
    component: string
  }
  content: AdminInvitationContent
  expiresAt: string | null
}

interface PublicTemplateDemoPayload {
  slug: string
  photos: TemplateDemoPhotos
}

const route = useRoute()
const slug = String(route.params.slug ?? '')
const staticInvitation = getInvitation(slug)
const staticTemplate = getTemplateBySlug(slug)

let initialData: InvitationData
let templateComponentName: string
let templateName: string
let isDemo = false

if (staticInvitation) {
  const source = staticInvitation.data
  initialData = {
    ...source,
    couple: {
      person1: { ...source.couple.person1 },
      person2: { ...source.couple.person2 },
    },
  }
  templateComponentName = staticInvitation.template
  templateName = templates.find(t => t.component === staticInvitation.template)?.name ?? staticInvitation.template
  // Demo katalog = slug template (aurelia, florena, …); undangan contoh seperti
  // `budi-sinta` bukan demo walaupun datanya statis.
  isDemo = isDemoInvitationSlug(slug)
}
else {
  // Undangan yang dikelola admin: baca snapshot `content` yang sudah dipublikasikan.
  let payload: PublicInvitationPayload | null = null

  try {
    const response = await $fetch<{ ok: true, data: PublicInvitationPayload }>(
      `/api/v1/public/invitations/${encodeURIComponent(slug)}`,
    )
    payload = response.data
  }
  catch {
    payload = null
  }

  if (!payload) {
    throw createError({ statusCode: 404, statusMessage: 'Undangan tidak ditemukan' })
  }

  initialData = contentToInvitationData(payload.content)
  templateComponentName = payload.template.component
  templateName = payload.template.name
}

const invitationData = ref<InvitationData>(initialData)

// Demo template bisa di-override fotonya dari Admin → Template.
//
// Override diambil saat render server (termasuk saat prerender) supaya HTML
// pertama sudah memuat foto yang benar. Sebelumnya pengambilan hanya terjadi
// di `onMounted`, sehingga paint pertama selalu menampilkan foto dummy statis
// lalu menukarnya setelah hidrasi (kedipan foto yang salah).
//
// Setelah halaman aktif, data tetap disegarkan di client agar perubahan dari
// admin langsung berlaku tanpa build ulang.
if (isDemo) {
  const { data: demoPhotos, refresh: refreshDemoPhotos } = await useAsyncData(
    `template-demo:${slug}`,
    async (): Promise<Partial<TemplateDemoPhotos> | null> => {
      try {
        const response = await $fetch<{ ok: true, data: PublicTemplateDemoPayload }>(
          `/api/v1/public/templates/${encodeURIComponent(slug)}/demo`,
        )
        return response.data.photos
      }
      catch {
        // Override tidak tersedia: tetap memakai foto demo statis bawaan.
        return null
      }
    },
    { default: () => null },
  )

  if (demoPhotos.value) {
    applyTemplateDemoPhotos(invitationData.value, demoPhotos.value)
  }

  onMounted(async () => {
    await refreshDemoPhotos()

    if (demoPhotos.value) {
      applyTemplateDemoPhotos(invitationData.value, demoPhotos.value)
    }
  })
}

// Formulir RSVP/Ucapan wajib mode lokal saat pratinjau draft: jangan pernah
// mengirim data tamu ke database dari halaman pratinjau admin.
setPreviewMode(false)

const TemplateComponent = resolveTemplateComponent(templateComponentName)

if (!TemplateComponent) {
  throw createError({ statusCode: 404, statusMessage: 'Template tidak ditemukan' })
}

const coupleTitle = `${invitationData.value.couple.person1.name} & ${invitationData.value.couple.person2.name}`
const title = isDemo && staticTemplate ? `Demo ${staticTemplate.name}` : `Undangan ${coupleTitle}`
const description = isDemo && staticTemplate
  ? `${staticTemplate.description} Lihat demo undangan digital ${staticTemplate.name}.`
  : `Undangan digital ${coupleTitle} — ${invitationData.value.dateLabel}.`

// Open Graph butuh URL absolut. Utamakan foto cover pasangan agar preview
// WhatsApp/media sosial tampil sebagai foto, bukan mockup SVG template.
const ogImagePath = invitationData.value.coverImage || staticTemplate?.previewImage || '/og-cover.png'
const ogImage = ogImagePath.startsWith('http') ? ogImagePath : `${siteConfig.url}${ogImagePath}`

// Undangan memakai native scroll — Lenis sudah dimatikan otomatis
// di route ini oleh plugin lenis (init/destroy per route).

useHead({
  title,
  link: [
    ...fontLinkTags(templateFontUrls(templateComponentName)),
    { rel: 'canonical', href: `${siteConfig.url}/${slug}` },
  ],
  htmlAttrs: { class: 'template-route' },
})
useSeoMeta({
  title,
  description,
  ogTitle: `${title} | ${siteConfig.brand}`,
  ogDescription: staticTemplate?.description ?? description,
  ogImage,
  ogImageAlt: `Undangan ${coupleTitle}`,
  ogUrl: `${siteConfig.url}/${slug}`,
  twitterCard: 'summary_large_image',
  twitterTitle: `${title} | ${siteConfig.brand}`,
  twitterDescription: staticTemplate?.description ?? description,
  twitterImage: ogImage,
})
</script>
