import type { Component } from 'vue'
import type { TemplateComponentName } from '~/types/invitation'
import AureliaTemplate from './AureliaTemplate.vue'
import FlorenaTemplate from './FlorenaTemplate.vue'
import AmaliaTemplate from './AmaliaTemplate.vue'
import RosaliaTemplate from './RosaliaTemplate.vue'
import AzureGardenTemplate from './AzureGardenTemplate.vue'
import AzureGardenAriaTemplate from './AzureGardenAriaTemplate.vue'
import YusufAnggiTemplate from './YusufAnggiTemplate.vue'
import NoirGoldTemplate from './NoirGoldTemplate.vue'
import CielaTemplate from './CielaTemplate.vue'
import VintageJawaTemplate from './VintageJawaTemplate.vue'
import SinemaTemplate from './SinemaTemplate.vue'
import AmberVowTemplate from './AmberVowTemplate.vue'
import HarumGannyTemplate from './HarumGannyTemplate.vue'
import RioLukmaTemplate from './RioLukmaTemplate.vue'
import AmaliaFajarTemplate from './AmaliaFajarTemplate.vue'

/**
 * Registry template — static import (bukan dynamic import) agar
 * production build tetap aman dan semua template ter-bundle pasti.
 * Key = `component` dari CatalogTemplate = slug template.
 *
 * Template baru: import di sini + daftarkan dengan key slug-nya.
 */
export const templateRegistry: Record<TemplateComponentName, Component> = {
  aurelia: AureliaTemplate,
  florena: FlorenaTemplate,
  amalia: AmaliaTemplate,
  rosalia: RosaliaTemplate,
  'azure-garden': AzureGardenTemplate,
  'azure-garden-aria': AzureGardenAriaTemplate,
  'yusuf-anggi': YusufAnggiTemplate,
  'noir-gold': NoirGoldTemplate,
  ciela: CielaTemplate,
  'vintage-jawa': VintageJawaTemplate,
  sinema: SinemaTemplate,
  'amber-vow': AmberVowTemplate,
  'harum-ganny': HarumGannyTemplate,
  'rio-lukma': RioLukmaTemplate,
  'amalia-fajar': AmaliaFajarTemplate,
}

export function resolveTemplateComponent(name: string): Component | undefined {
  return (templateRegistry as Record<string, Component>)[name]
}
