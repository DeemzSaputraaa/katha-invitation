import { demoUrlSlugs, templates } from './templates'

/**
 * Slug yang URL-nya adalah DEMO katalog, bukan undangan di database.
 *
 * Demo selalu memakai state lokal supaya pengunjung katalog tidak menulis data
 * ke database. Undangan sungguhan memakai slug sendiri (mis.
 * `budi-sinta`) sehingga tetap diarahkan ke API RSVP.
 *
 * `amalia` belum masuk katalog (masih portofolio), tetapi URL `/amalia` tetap
 * demo.
 */
const demoTemplateSlugs = new Set<string>([
  ...templates.map(template => template.slug),
  'amalia',
  ...Object.keys(demoUrlSlugs),
])

export function isDemoInvitationSlug(slug: string): boolean {
  return demoTemplateSlugs.has(slug.trim().toLowerCase())
}
