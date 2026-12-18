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

  it('slug tak dikenal jatuh ke font landing (bukan font sistem)', () => {
    expect(templateFontUrls('template-baru')).toEqual([fontLinks.landing])
  })

  it('hanya satu stylesheet per halaman undangan', () => {
    for (const template of templates) {
      expect(templateFontUrls(template.slug).length).toBeLessThanOrEqual(1)
    }
  })

  it('tiap stylesheet hanya memuat keluarga font yang dipakai', () => {
    expect(fontLinks.landing).toContain('Fraunces')
    expect(fontLinks.landing).toContain('Plus+Jakarta+Sans')
    expect(fontLinks.editorial).toContain('Fraunces')
    expect(fontLinks.editorial).toContain('Plus+Jakarta+Sans')
    // Brand Katha hanya memakai dua keluarga font; jangan tambah yang lain.
    for (const url of Object.values(fontLinks)) {
      expect(url).not.toContain('Cinzel')
      expect(url).not.toContain('Cormorant')
      expect(url).not.toContain('Prata')
      expect(url).not.toContain('Manrope')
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
