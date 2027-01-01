import { asc, eq } from 'drizzle-orm'
import { templates } from '../../database/schema'
import { getDb } from '../../utils/db'
import { normalizeTemplateDemoPhotos, type NormalizedTemplateDemoPhotos } from '../../utils/template-demo-photos'

export interface PublicTemplateDemo {
  slug: string
  name: string
  component: string
  isActive: boolean
  theme: Record<string, unknown>
  photos: NormalizedTemplateDemoPhotos
}

/** Override foto demo untuk halaman `/demo` sebuah template. Null bila template tidak ada. */
export async function getTemplateDemoBySlug(slug: string): Promise<PublicTemplateDemo | null> {
  const [row] = await getDb()
    .select({
      slug: templates.slug,
      name: templates.name,
      component: templates.component,
      isActive: templates.isActive,
      theme: templates.defaultThemeConfig,
      demoPhotos: templates.demoPhotos,
    })
    .from(templates)
    .where(eq(templates.slug, slug))
    .limit(1)

  if (!row) {
    return null
  }

  return {
    slug: row.slug,
    name: row.name,
    component: row.component,
    isActive: row.isActive,
    theme: row.theme,
    photos: normalizeTemplateDemoPhotos(row.demoPhotos),
  }
}

/** Template aktif untuk katalog publik (termasuk yang dibuat dari admin). */
export async function listActiveTemplates() {
  return getDb()
    .select({
      id: templates.id,
      slug: templates.slug,
      component: templates.component,
      name: templates.name,
      category: templates.category,
      description: templates.description,
      previewImage: templates.previewImage,
    })
    .from(templates)
    .where(eq(templates.isActive, true))
    .orderBy(asc(templates.sortOrder), asc(templates.name))
}
