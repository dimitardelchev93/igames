import { lengthInPixels } from './cssLengths'

describe('lengthInPixels', () => {
  it('reads px as it is and rem at 16px', () => {
    expect(lengthInPixels(12.5, 'px')).toBe(12.5)
    expect(lengthInPixels(1.5, 'rem')).toBe(24)
  })

  it('reads em at the font size of the element', () => {
    expect(lengthInPixels(0.5, 'em', { fontSize: 20 })).toBe(10)
  })

  it('reads vw at the window width and cqi at the container width', () => {
    const basis = { windowWidth: 1600, containerWidth: 400 }

    expect(lengthInPixels(10, 'vw', basis)).toBe(160)
    expect(lengthInPixels(10, 'cqi', basis)).toBe(40)
  })

  it.each(['em', 'vw', 'cqi'] as const)('refuses %s without its basis', (unit) => {
    expect(() => lengthInPixels(1, unit)).toThrow(`No basis for a length in ${unit}`)
  })
})
