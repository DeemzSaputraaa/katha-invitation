import { describe, expect, it } from 'vitest'
import {
  fontLinkTags,
  fontLinks,
  landingFontLinkTags,
  templateFontKeys,
  templateFontUrls,
} from '../../app/utils/invitation-fonts'
import { templates } from '../../app/data/templates'

describe('peta font per template', () => {
  it('memetakan semua template katalog', () => {
    for (const template of templates) {
      expect(template.slug in templateFontKeys).toBe(true)
    }
  })

  it('amalia tidak memuat Google Fonts (font lokal)', () => {
    expect(templateFontUrls('amalia')).toEqual([])
  })

  it('aurelia, florena, rosalia memakai Fraunces + Plus Jakarta Sans', () => {
    for (const slug of ['aurelia', 'florena', 'rosalia']) {
      expect(templateFontUrls(slug)).toEqual([fontLinks.editorial])
    }
  })

  it('azure-garden, azure-garden-aria, dan yusuf-anggi memakai Cormorant Garamond + Manrope', () => {
    for (const slug of ['azure-garden', 'azure-garden-aria', 'yusuf-anggi']) {
      expect(templateFontUrls(slug)).toEqual([fontLinks.azure])
    }
  })

  it('noir-gold memakai Cinzel + Jost', () => {
    expect(templateFontUrls('noir-gold')).toEqual([fontLinks.noir])
  })

  it('ciela memakai Prata + Outfit', () => {
    expect(templateFontUrls('ciela')).toEqual([fontLinks.ciela])
  })

  it('slug tak dikenal jatuh ke font landing (bukan font sistem)', () => {
    expect(templateFontUrls('template-baru')).toEqual([fontLinks.landing])
  })

  it('hanya satu stylesheet per halaman undangan', () => {
    for (const template of templates) {
      expect(templateFontUrls(template.slug).length).toBeLessThanOrEqual(1)
    }
  })

  it('brand platform Katha hanya memakai Fraunces + Plus Jakarta Sans', () => {
    for (const key of ['landing', 'editorial'] as const) {
      expect(fontLinks[key]).toContain('Fraunces')
      expect(fontLinks[key]).toContain('Plus+Jakarta+Sans')
      expect(fontLinks[key]).not.toContain('Cinzel')
      expect(fontLinks[key]).not.toContain('Cormorant')
      expect(fontLinks[key]).not.toContain('Prata')
      expect(fontLinks[key]).not.toContain('Manrope')
    }
  })
})

describe('tag <link> untuk useHead', () => {
  it('membuat tag stylesheet', () => {
    expect(fontLinkTags([fontLinks.editorial])).toEqual([
      { rel: 'stylesheet', href: fontLinks.editorial },
    ])
  })

  it('halaman platform memakai satu pasang font landing', () => {
    expect(landingFontLinkTags()).toEqual([
      { rel: 'stylesheet', href: fontLinks.landing },
    ])
  })
})
