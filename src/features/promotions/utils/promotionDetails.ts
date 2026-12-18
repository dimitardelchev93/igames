import type {
  PromotionArt,
  PromotionDetailsPage,
  PromotionDetailsText,
} from '@/content/entries/promotions'
import { getSectionContent } from '@/content/sectionContent'
import type { Language } from '@/i18n/languages'

export type PromotionDetails = Readonly<{ text: PromotionDetailsText; art: PromotionArt }>

/**
 * The text of a promotion page in a language, and the art of the panel that
 * leads to it. Call it on the server.
 */
export async function readPromotionDetails(
  page: PromotionDetailsPage,
  language: Language,
): Promise<PromotionDetails> {
  const content = await getSectionContent('promotions', language)
  const panel = content.panels.find(
    (candidate) =>
      candidate.kind === 'spotlight' &&
      candidate.target.kind === 'details' &&
      candidate.target.page === page,
  )
  if (!panel) {
    throw new Error(`No promotion panel leads to the page ${page}`)
  }
  return { text: content.detailsText[page], art: panel.art }
}
