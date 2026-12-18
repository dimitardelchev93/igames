import { getCatalogue } from '@/content/catalogueLoader'
import { getSectionContent } from '@/content/sectionContent'
import type { Language } from '@/i18n/languages'

import type { PromotionPanelProps } from '../components/PromotionPanel'
import { promotionTargetAddress } from './promotionTargets'

export type PromotionPanelItem = Readonly<{ id: string; panel: PromotionPanelProps }>

/**
 * The panels of the promotion rail in one language, ready to draw: the text
 * of the language and, for a panel with a target, the catalogue address of
 * its arrow. Call it on the server.
 */
export async function getPromotionPanels(language: Language): Promise<PromotionPanelItem[]> {
  const [content, catalogue] = await Promise.all([
    getSectionContent('promotions', language),
    getCatalogue(language),
  ])
  return content.panels.map((panel) => ({
    id: panel.id,
    panel:
      panel.kind === 'picture'
        ? { kind: 'picture', art: panel.art, text: content.panelText[panel.id] }
        : {
            kind: 'text',
            art: panel.art,
            titleSize: panel.titleSize,
            text: content.panelText[panel.id],
            href: panel.target
              ? promotionTargetAddress(panel.target, catalogue, language)
              : undefined,
          },
  }))
}
