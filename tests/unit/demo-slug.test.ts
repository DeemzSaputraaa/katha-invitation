import { describe, expect, it } from 'vitest'
import { isDemoInvitationSlug } from '../../app/data/demo'
import { catalogTemplates, demoPath, resolveDemoSlug, templates } from '../../app/data/templates'
import { RESERVED_INVITATION_SLUGS } from '../../server/utils/slug'

describe('isDemoInvitationSlug', () => {
  it('menganggap semua slug template katalog sebagai demo', () => {
    for (const template of templates) {
      expect(isDemoInvitationSlug(template.slug)).toBe(true)
    }
  })

  it('memberi alamat demo sesuai nama template', () => {
    expect(demoPath('yusuf-anggi')).toBe('/emerald-vow')
    expect(demoPath('rosalia')).toBe('/rose-royale')
    expect(resolveDemoSlug('emerald-vow')).toBe('yusuf-anggi')
    expect(demoPath('tema-admin')).toBe('/tema-admin')
  })

  it('mencadangkan semua alamat demo dan menganggapnya demo', () => {
    for (const template of catalogTemplates) {
      const urlSlug = demoPath(template.slug).slice(1)
      expect(isDemoInvitationSlug(urlSlug)).toBe(true)
      expect(RESERVED_INVITATION_SLUGS.has(urlSlug)).toBe(true)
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
