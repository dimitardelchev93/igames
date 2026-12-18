/** @jest-environment node */
import { compileSass } from '../../../tests/helpers/sass'
import { readDeclarations } from './compileSass'
import { evaluateClamp as evaluateAtWidth } from './evaluateClamp'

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

  it('writes a container length in cqi with the exact value at both container widths', () => {
    const width = compileValue('fluid.fluid-container-length(224px, 271.21px, 980px, 1280px)')

    expect(width).toMatch(/^clamp\(224px, [\d.]+px \+ [\d.]+cqi, 271.21px\)$/)
    expect(evaluateAtWidth(width, 980)).toBeCloseTo(224, 2)
    expect(evaluateAtWidth(width, 1130)).toBeCloseTo(247.605, 2)
    expect(evaluateAtWidth(width, 1280)).toBeCloseTo(271.21, 2)
    expect(evaluateAtWidth(width, 1500)).toBe(271.21)
  })

  it('stops the build when browser zoom would not enlarge a font size', () => {
    expect(() => compileValue('fluid.fluid-type(8px, 48px)')).toThrow(
      'so browser zoom would not enlarge it',
    )
  })
})
