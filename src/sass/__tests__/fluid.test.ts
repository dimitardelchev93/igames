/** @jest-environment node */
import { compileSass, readDeclarations } from './compileSass'

const rootFontSize = 16

/**
 * Evaluates a compiled `clamp(min, fixed + slope vw, max)` at a window width,
 * in px, for the default root font size.
 */
function evaluateAtWidth(value: string, windowWidth: number): number {
  const toPx = (term: string): number => {
    const match = /^(-?[\d.]+)(px|rem|vw)$/.exec(term.trim())
    if (!match?.[1]) {
      throw new Error(`Unexpected term "${term}" in ${value}`)
    }
    const amount = Number(match[1])
    if (match[2] === 'rem') return amount * rootFontSize
    if (match[2] === 'vw') return (amount * windowWidth) / 100
    return amount
  }
  const clamp = /^clamp\((.+?), (.+), (.+?)\)$/.exec(value)
  if (!clamp?.[1] || !clamp[2] || !clamp[3]) {
    throw new Error(`Not a clamp() value: ${value}`)
  }
  const preferred = clamp[2].split('+').reduce((total, term) => total + toPx(term), 0)
  return Math.min(Math.max(preferred, toPx(clamp[1])), toPx(clamp[3]))
}

function compileValue(expression: string): string {
  const css = compileSass(`@use 'fluid'; .value { value: ${expression}; }`)
  return readDeclarations(css, '.value').value ?? ''
}

describe('fluid sizes', () => {
  it('gives the exact value at both reference widths and a constant value outside them', () => {
    const display = compileValue('fluid.fluid-type(32px, 48px)')

    expect(display).toMatch(/^clamp\([\d.]+rem, [\d.]+rem \+ [\d.]+vw, [\d.]+rem\)$/)
    expect(evaluateAtWidth(display, 402)).toBeCloseTo(32, 2)
    expect(evaluateAtWidth(display, 1600)).toBeCloseTo(48, 2)
    expect(evaluateAtWidth(display, 280)).toBe(32)
    expect(evaluateAtWidth(display, 3840)).toBe(48)
  })

  it('writes lengths in px and accepts a custom width range', () => {
    const gap = compileValue('fluid.fluid-length(24px, 48px)')
    const gutter = compileValue('fluid.fluid-length(12px, 16px, 280px, 402px)')

    expect(gap).toMatch(/^clamp\(24px, [\d.]+px \+ [\d.]+vw, 48px\)$/)
    expect(evaluateAtWidth(gap, 1000)).toBeCloseTo(24 + (24 * 598) / 1198, 2)
    expect(evaluateAtWidth(gutter, 280)).toBeCloseTo(12, 2)
    expect(evaluateAtWidth(gutter, 402)).toBe(16)
  })

  it('stops the build when browser zoom would not enlarge a font size', () => {
    expect(() => compileValue('fluid.fluid-type(8px, 48px)')).toThrow(
      'so browser zoom would not enlarge it',
    )
  })
})
