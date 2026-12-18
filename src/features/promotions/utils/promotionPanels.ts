import { getCatalogue } from '@/content/catalogueLoader'
import { getSectionContent } from '@/content/sectionContent'
import type { Language } from '@/i18n/languages'

import type { PromotionPanelProps } from '../components/PromotionPanel'
import { promotionTargetAddress } from './promotionTargets'

export type PromotionPanelItem = Readonly<{ id: string; panel: PromotionPanelProps }>

/**
 * The panels of the promotion rail in one language, ready to draw: the text
 * of the language and, for a panel with a target, the address of its arrow
 * or of the whole spotlight panel. Call it on the server.
 */
export async function getPromotionPanels(language: Language): Promise<PromotionPanelItem[]> {
  const [content, catalogue] = await Promise.all([
    getSectionContent('promotions', language),
    getCatalogue(language),
  ])
  return content.panels.map((panel) => ({
    id: panel.id,
    panel:
      panel.kind === 'spotlight'
        ? {
            kind: 'spotlight',
            art: panel.art,
            titleSize: panel.titleSize,
            text: content.panelText[panel.id],
            href: promotionTargetAddress(panel.target, catalogue, language),
          }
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
