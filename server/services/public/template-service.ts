import { eq } from 'drizzle-orm'
import { templates } from '../../database/schema'
import { getDb } from '../../utils/db'
import { normalizeTemplateDemoPhotos, type NormalizedTemplateDemoPhotos } from '../../utils/template-demo-photos'

export interface PublicTemplateDemo {
  slug: string
  photos: NormalizedTemplateDemoPhotos
}

/** Override foto demo untuk halaman `/demo` sebuah template. Null bila template tidak ada. */
export async function getTemplateDemoBySlug(slug: string): Promise<PublicTemplateDemo | null> {
  const [row] = await getDb()
    .select({ slug: templates.slug, demoPhotos: templates.demoPhotos })
    .from(templates)
    .where(eq(templates.slug, slug))
    .limit(1)

  if (!row) {
    return null
  }

  return {
    slug: row.slug,
    photos: normalizeTemplateDemoPhotos(row.demoPhotos),
  }
}
