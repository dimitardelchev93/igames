/**
 * A part that is not text, such as a border, a fill or a tick, that the
 * reference draws below 3:1 against the colour next to it. The owner decided
 * that these parts stay as drawn. The automated rules do not measure parts
 * that are not text, so a unit test of the tokens measures each ratio again.
 */
export type NonTextContrastCase = Readonly<{
  name: string
  foreground: string
  background: string
  ratio: number
}>

/**
 * The known cases that are not text, with the colour of the part, the colour
 * next to it as the eye sees it, and the measured ratio.
 */
export const knownNonTextContrastCases: readonly NonTextContrastCase[] = [
  {
    name: 'chip border, brand violet on the category strip',
    foreground: '#8a2be2',
    background: '#231231',
    ratio: 2.93,
  },
  {
    name: 'field border, mist at 25% on the field surface',
    foreground: '#605568',
    background: '#2f2239',
    ratio: 2.13,
  },
  {
    name: 'progress fill end, brand violet on the track in the header',
    foreground: '#8a2be2',
    background: '#2a1e34',
    ratio: 2.64,
  },
  {
    name: 'tick of the current language row, brand violet on the row',
    foreground: '#8a2be2',
    background: '#301648',
    ratio: 2.64,
  },
]
