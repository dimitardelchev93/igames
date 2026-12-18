const rootFontSize = 16

/**
 * Evaluates a compiled `clamp(min, fixed + slope unit, max)` value in px, for
 * the default root font size. `variableWidth` is the window width for a `vw`
 * term and the container width for a `cqi` term.
 */
export function evaluateClamp(value: string, variableWidth: number): number {
  const toPx = (term: string): number => {
    const match = /^(-?[\d.]+)(px|rem|vw|cqi)$/.exec(term.trim())
    if (!match?.[1]) {
      throw new Error(`Unexpected term "${term}" in ${value}`)
    }
    const amount = Number(match[1])
    if (match[2] === 'rem') return amount * rootFontSize
    if (match[2] === 'vw' || match[2] === 'cqi') return (amount * variableWidth) / 100
    return amount
  }
  const clamp = /^clamp\((.+?), (.+), (.+?)\)$/.exec(value)
  if (!clamp?.[1] || !clamp[2] || !clamp[3]) {
    throw new Error(`Not a clamp() value: ${value}`)
  }
  const preferred = clamp[2]
    .replace(/ - /g, ' + -')
    .split(' + ')
    .reduce((total, term) => total + toPx(term), 0)
  return Math.min(Math.max(preferred, toPx(clamp[1])), toPx(clamp[3]))
}
