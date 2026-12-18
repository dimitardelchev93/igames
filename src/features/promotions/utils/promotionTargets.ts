import { gamesPagePath } from '@/config/routes'
import type { PromotionTarget } from '@/content/entries/promotions'
import type { Catalogue } from '@/features/games/types/catalogue'
import {
  defaultCatalogueFilters,
  writeCatalogueFilters,
} from '@/features/games/utils/catalogueFilters'
import { pathForLanguage } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

/**
 * The Games page address of a promotion target in a language: the catalogue
 * filtered by one category or by one supplier.
 */
export function promotionTargetAddress(
  target: PromotionTarget,
  catalogue: Catalogue,
  language: Language,
): string {
  const filters =
    target.kind === 'category'
      ? { ...defaultCatalogueFilters, category: target.category }
      : { ...defaultCatalogueFilters, suppliers: [target.supplier] }
  const query = writeCatalogueFilters(filters, catalogue)
  const path = pathForLanguage(gamesPagePath, language)
  return query === '' ? path : `${path}?${query}`
}
