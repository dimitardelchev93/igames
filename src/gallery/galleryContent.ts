/**
 * The marker of the gallery markup. The release checks search the production
 * output for it and expect no match.
 */
export const galleryMarker = 'igames-component-gallery'

/**
 * The address of the gallery page that shows the page layout with a
 * placeholder block in each slot.
 */
export const galleryPageLayoutPath = '/gallery/page-layout'

/**
 * The container widths at which the gallery shows each component, in CSS px:
 * the narrowest supported width, the phone reference, a tablet and the
 * desktop column.
 */
export const galleryFrameWidths = [280, 402, 768, 1280] as const

/**
 * Long labels that must wrap without clipped text or overflow.
 */
export const longFinnishLabels = {
  action: 'Lataa lisää pelejä tästä valikoimasta',
  word: 'Talletusrajoitusasetuksiin',
  iconName: 'Palkinnot, kaksi uutta lukematonta ilmoitusta',
  dialogTitle: 'Vastuullisen pelaamisen asetukset ja talletusrajoitusten muuttaminen',
  dialogText:
    'Voit muuttaa talletusrajoituksia ja pelitauon asetuksia milloin tahansa. Muutos tulee voimaan heti, kun tallennat sen.',
  close: 'Sulje ikkuna',
} as const

/**
 * Neutral demo options for the filters dialog. The list is long, so the
 * dialog body must scroll in a short window.
 */
export const demoFilterOptions = Array.from(
  { length: 17 },
  (_, index) => `Demo supplier ${index + 1}`,
)

/**
 * The token that the demonstration changes. Every control reads it through
 * the shared focus ring.
 */
export const focusRingColorToken = '--focus-ring-color'

/**
 * The focus ring colours of the token demonstration. Each has at least 3:1
 * on every page surface. The colours are in the palette of the design
 * system; the demonstration stylesheet names them on the root element.
 */
export const focusRingChoices = [
  { id: 'brand-pink', label: 'Brand pink (default)', value: null },
  { id: 'cyan', label: 'Cyan', value: 'var(--gallery-focus-cyan)' },
  { id: 'yellow', label: 'Yellow', value: 'var(--gallery-focus-yellow)' },
] as const

export type FocusRingChoiceId = (typeof focusRingChoices)[number]['id']
