import type { ProviderEntry } from '@/content/entries/providers'
import { gamesPagePath } from '@/config/routes'
import type { Catalogue } from '@/features/games/types/catalogue'
import {
  defaultCatalogueFilters,
  writeCatalogueFilters,
} from '@/features/games/utils/catalogueFilters'
import type { Dictionary } from '@/i18n/dictionary'
import { pathForLanguage } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

export type ProviderLinkTarget = Readonly<{ href: string; external: boolean; name: string }>

/**
 * The catalogue address that shows the games of one supplier, in a language.
 */
export function supplierCatalogueAddress(
  supplier: ProviderEntry['supplier'],
  catalogue: Catalogue,
  language: Language,
): string {
  const query = writeCatalogueFilters(
    { ...defaultCatalogueFilters, suppliers: [supplier] },
    catalogue,
  )
  const path = pathForLanguage(gamesPagePath, language)
  return query === '' ? path : `${path}?${query}`
}

/**
 * Where a provider tile leads and the name of its link. A website opens in a
 * new tab, and its name says so; a catalogue placeholder stays on the site.
 */
export function providerLinkTarget(
  provider: ProviderEntry,
  catalogue: Catalogue,
  language: Language,
  text: Dictionary['providers'],
): ProviderLinkTarget {
  if (provider.link.kind === 'website') {
    return {
      href: provider.link.address,
      external: true,
      name: text.opensInNewTab.replace('{name}', provider.name),
    }
  }
  return {
    href: supplierCatalogueAddress(provider.supplier, catalogue, language),
    external: false,
    name: provider.name,
  }
}
