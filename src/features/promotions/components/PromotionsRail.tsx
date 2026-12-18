import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { getPromotionPanels } from '../utils/promotionPanels'
import { PromotionsContent } from './PromotionsContent'

/**
 * The promotion rail of a page in one language. It reads the panels from the
 * content layer and the control labels from the dictionary. Pass it to the
 * `promotions` slot of the Games page shell.
 */
export async function PromotionsRail({ language }: Readonly<{ language: Language }>) {
  const text = getDictionary(language).promotions
  return (
    <PromotionsContent
      label={text.listLabel}
      controls={{ previous: text.previous, next: text.next }}
      slides={{ label: text.slidesLabel, slideLabel: text.slideLabel }}
      panels={await getPromotionPanels(language)}
    />
  )
}
