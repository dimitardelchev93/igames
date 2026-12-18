/**
 * The root font size of the tests, in px: the browser default, so 1rem is
 * 16px.
 */
export const rootFontSize = 16

export type LengthUnit = 'px' | 'rem' | 'em' | 'vw' | 'cqi'

/**
 * What a relative unit refers to. `em` follows the font size of the element,
 * `vw` the window width and `cqi` the width of the query container. The two
 * widths stay separate: a length uses the one that its unit names.
 */
export type LengthBasis = Readonly<{
  fontSize?: number
  windowWidth?: number
  containerWidth?: number
}>

function requireBasis(value: number | undefined, unit: LengthUnit): number {
  if (value === undefined) {
    throw new Error(`No basis for a length in ${unit}`)
  }
  return value
}

/**
 * The length in px of an amount in one CSS unit.
 */
export function lengthInPixels(amount: number, unit: LengthUnit, basis: LengthBasis = {}): number {
  switch (unit) {
    case 'px':
      return amount
    case 'rem':
      return amount * rootFontSize
    case 'em':
      return amount * requireBasis(basis.fontSize, unit)
    case 'vw':
      return (amount * requireBasis(basis.windowWidth, unit)) / 100
    case 'cqi':
      return (amount * requireBasis(basis.containerWidth, unit)) / 100
  }
}
