<template>
  <div class="min-h-screen bg-white">
    <!-- Renderer undangan: Template (design) + Data (konten).
      Urutan sumber data:
      1. Data statis di `app/data/invitations.ts` (demo katalog + undangan contoh).
      2. API publik (`/api/v1/public/invitations/:slug`) untuk undangan yang
         dikelola lewat dashboard admin. -->
    <component :is="TemplateComponent" :data="invitationData" :template-name="templateName" v-bind="themeProps" />
  </div>
</template>

<script setup lang="ts">
import { getInvitation } from '~/data/invitations'
import { isDemoInvitationSlug } from '~/data/demo'
import { templates, getTemplateBySlug, demoPath, resolveDemoSlug } from '~/data/templates'
import { resolveTemplateComponent } from '~/components/invitation/templates/registry'
import { contentToInvitationData } from '~/utils/invitation-mapping'
import { applyTemplateDemoPhotos } from '~/utils/template-demo'
import { setPreviewMode } from '~/utils/static-invitation'
import { fontLinkTags, templateFontUrls } from '~/utils/invitation-fonts'
import { isThemeable, themeFontUrls } from '~/utils/invitation-theme'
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
    theme?: Record<string, unknown>
  }
  content: AdminInvitationContent
  expiresAt: string | null
}

interface PublicTemplateDemoPayload {
  slug: string
  name: string
  component: string
  isActive: boolean
  theme: Record<string, unknown>
  photos: TemplateDemoPhotos
}

const route = useRoute()
const urlSlug = String(route.params.slug ?? '')
// Alamat demo memakai nama template; data & API tetap memakai slug internal.
const slug = resolveDemoSlug(urlSlug)

// Alamat lama (mis. `/yusuf-anggi`) dialihkan ke nama template.
if (slug === urlSlug && demoPath(slug) !== `/${urlSlug}`) {
  await navigateTo({ path: demoPath(slug), query: route.query, hash: route.hash }, { redirectCode: 301 })
}

const staticInvitation = getInvitation(slug)
const staticTemplate = getTemplateBySlug(slug)

let initialData: InvitationData
let templateComponentName: string
let templateName: string
let isDemo = false
/** Demo template yang dibuat dari admin (slug-nya tidak ada di data statis). */
let isAdminDemo = false
const theme = ref<Record<string, unknown>>({})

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

  if (payload) {
    initialData = contentToInvitationData(payload.content)
    templateComponentName = payload.template.component
    templateName = payload.template.name
    theme.value = payload.template.theme ?? {}
  }
  else {
    // Bukan undangan: mungkin demo template bertema yang dibuat dari admin.
    let demo: PublicTemplateDemoPayload | null = null

    try {
      const response = await $fetch<{ ok: true, data: PublicTemplateDemoPayload }>(
        `/api/v1/public/templates/${encodeURIComponent(slug)}/demo`,
      )
      demo = response.data
    }
    catch {
      demo = null
    }

    const base = demo?.isActive && isThemeable(demo.component) ? getInvitation(demo.component) : undefined

    if (!demo || !base) {
      throw createError({ statusCode: 404, statusMessage: 'Undangan tidak ditemukan' })
    }

    const source = base.data
    initialData = {
      ...source,
      couple: {
        person1: { ...source.couple.person1 },
        person2: { ...source.couple.person2 },
      },
    }
    applyTemplateDemoPhotos(initialData, demo.photos)
    templateComponentName = demo.component
    templateName = demo.name
    theme.value = demo.theme
    isAdminDemo = true
  }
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
  const { data: demoOverride, refresh: refreshDemo } = await useAsyncData(
    `template-demo:${slug}`,
    async (): Promise<PublicTemplateDemoPayload | null> => {
      try {
        const response = await $fetch<{ ok: true, data: PublicTemplateDemoPayload }>(
          `/api/v1/public/templates/${encodeURIComponent(slug)}/demo`,
        )
        return response.data
      }
      catch {
        // Override tidak tersedia: tetap memakai foto demo statis bawaan.
        return null
      }
    },
    { default: () => null },
  )

  const applyDemo = () => {
    if (!demoOverride.value) return
    applyTemplateDemoPhotos(invitationData.value, demoOverride.value.photos)
    theme.value = demoOverride.value.theme ?? {}
  }

  applyDemo()

  onMounted(async () => {
    await refreshDemo()
    applyDemo()
  })
}

// Formulir RSVP/Ucapan wajib mode lokal saat pratinjau draft: jangan pernah
// mengirim data tamu ke database dari halaman pratinjau admin.
// Demo dari admin juga tidak boleh menyimpan RSVP.
setPreviewMode(isAdminDemo)

const TemplateComponent = resolveTemplateComponent(templateComponentName)

const themeProps = computed(() => isThemeable(templateComponentName) ? { theme: theme.value } : {})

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
    ...fontLinkTags([
      ...templateFontUrls(templateComponentName),
      ...(isThemeable(templateComponentName) ? themeFontUrls(theme.value) : []),
    ]),
    { rel: 'canonical', href: `${siteConfig.url}/${urlSlug}` },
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
  ogUrl: `${siteConfig.url}/${urlSlug}`,
  twitterCard: 'summary_large_image',
  twitterTitle: `${title} | ${siteConfig.brand}`,
  twitterDescription: staticTemplate?.description ?? description,
  twitterImage: ogImage,
})
</script>
