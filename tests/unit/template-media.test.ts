import { describe, expect, it } from 'vitest'
import { getTemplateMediaCapabilities } from '../../app/utils/template-media'

describe('kapabilitas media template', () => {
  it('hanya Yusuf & Anggi yang punya foto cover kiri panel opening', () => {
    expect(getTemplateMediaCapabilities('yusuf-anggi').leftCoverImage).toBe(true)
    expect(getTemplateMediaCapabilities('aurelia').leftCoverImage).toBe(false)
    expect(getTemplateMediaCapabilities('azure-garden-aria').leftCoverImage).toBe(false)
  })

  it('template dengan hero background hanya yang benar-benar merender foto hero', () => {
    for (const component of ['aurelia', 'florena', 'rosalia', 'noir-gold', 'ciela']) {
      expect(getTemplateMediaCapabilities(component).heroBackground).toBe(true)
    }

    for (const component of ['azure-garden', 'azure-garden-aria', 'yusuf-anggi', 'amalia']) {
      expect(getTemplateMediaCapabilities(component).heroBackground).toBe(false)
    }
  })

  it('semua template yang dikenal mendukung closing, cerita, dan galeri', () => {
    for (const component of [
      'aurelia',
      'florena',
      'rosalia',
      'amalia',
      'azure-garden',
      'azure-garden-aria',
      'yusuf-anggi',
      'noir-gold',
      'ciela',
    ]) {
      const caps = getTemplateMediaCapabilities(component)
      expect(caps.closingImage).toBe(true)
      expect(caps.storyPhotos).toBe(true)
      expect(caps.gallery).toBe(true)
    }
  })

  it('komponen tidak dikenal memakai kapabilitas aman tanpa field khusus', () => {
    expect(getTemplateMediaCapabilities('komponen-baru')).toEqual({
      leftCoverImage: false,
      heroBackground: false,
      closingImage: true,
      storyPhotos: true,
      gallery: true,
    })
    expect(getTemplateMediaCapabilities(null).heroBackground).toBe(false)
  })
})
