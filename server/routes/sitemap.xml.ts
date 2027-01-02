import { defineEventHandler, setResponseHeader } from 'h3'
import { siteConfig } from '../../app/data/site'
import { catalogTemplates, demoPath } from '../../app/data/templates'

/**
 * Sitemap halaman publik (diprerender saat build). Undangan pelanggan sengaja
 * tidak dicantumkan karena berisi data pribadi.
 */
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')

  const urls = ['/', '/katalog', ...catalogTemplates.map(template => demoPath(template.slug))]
    .map(path => `  <url><loc>${siteConfig.url}${path}</loc></url>`)

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
})
