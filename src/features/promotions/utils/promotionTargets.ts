import { gamesPagePath, pushPotsPagePath } from '@/config/routes'
import type { PromotionDetailsPage, PromotionTarget } from '@/content/entries/promotions'
import type { Catalogue } from '@/features/games/types/catalogue'
import {
  defaultCatalogueFilters,
  writeCatalogueFilters,
} from '@/features/games/utils/catalogueFilters'
import { pathForLanguage } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

/** The path of each promotion page, without a language. */
export const promotionDetailsPaths: Readonly<Record<PromotionDetailsPage, string>> = {
  'push-pots': pushPotsPagePath,
}

/**
 * The address of a promotion target in a language: the Games page filtered
 * by one category or by one supplier, or the page of one promotion.
 */
export function promotionTargetAddress(
  target: PromotionTarget,
  catalogue: Catalogue,
  language: Language,
): string {
  if (target.kind === 'details') {
    return pathForLanguage(promotionDetailsPaths[target.page], language)
  }
  const filters =
    target.kind === 'category'
      ? { ...defaultCatalogueFilters, category: target.category }
      : { ...defaultCatalogueFilters, suppliers: [target.supplier] }
  const query = writeCatalogueFilters(filters, catalogue)
  const path = pathForLanguage(gamesPagePath, language)
  return query === '' ? path : `${path}?${query}`
}
