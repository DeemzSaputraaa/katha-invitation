import { describe, expect, it } from 'vitest'
import { isDemoInvitationSlug } from '../../app/data/demo'
import { templates } from '../../app/data/templates'

describe('isDemoInvitationSlug', () => {
  it('menganggap semua slug template katalog sebagai demo', () => {
    for (const template of templates) {
      expect(isDemoInvitationSlug(template.slug)).toBe(true)
    }
  })

  it('menganggap amalia (portofolio) sebagai demo', () => {
    expect(isDemoInvitationSlug('amalia')).toBe(true)
  })

  it('tidak menganggap slug undangan nyata sebagai demo', () => {
    expect(isDemoInvitationSlug('budi-sinta')).toBe(false)
    expect(isDemoInvitationSlug('sinta-budi')).toBe(false)
  })

  it('tidak menganggap slug kosong sebagai demo', () => {
    expect(isDemoInvitationSlug('')).toBe(false)
  })

  it('mengabaikan huruf besar/kecil dan spasi', () => {
    expect(isDemoInvitationSlug('  Aurelia  ')).toBe(true)
    expect(isDemoInvitationSlug('BUDI-SINTA')).toBe(false)
  })
})
