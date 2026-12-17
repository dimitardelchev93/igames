/** @jest-environment node */
import { compileSass } from './compileSass'

function readRootTokens(): Map<string, string> {
  const css = compileSass(`@use 'tokens';`)
  const rootRule = /:root \{([^}]*)\}/.exec(css)?.[1] ?? ''
  return new Map(
    [...rootRule.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
      name,
      value.trim(),
    ]),
  )
}

type Rgb = readonly [number, number, number]

/**
 * Reads `#rrggbb` or `rgb(r g b / a%)` and lays a translucent colour over
 * the given surface, so the result is the colour that the eye sees.
 */
function resolveColour(value: string, surface: Rgb = [0, 0, 0]): Rgb {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value)
  if (hex) {
    return [1, 2, 3].map((index) => Number.parseInt(hex[index] ?? '0', 16)) as unknown as Rgb
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)$/.exec(value)
  if (!rgb) {
    throw new Error(`Cannot read the colour ${value}`)
  }
  const alpha = Number(rgb[4]) / 100
  return [1, 2, 3].map(
    (index) => Number(rgb[index]) * alpha + surface[index - 1]! * (1 - alpha),
  ) as unknown as Rgb
}

function relativeLuminance(colour: Rgb): number {
  const [red, green, blue] = colour.map((channel) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }) as unknown as Rgb
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(text: Rgb, surface: Rgb): number {
  const [lighter, darker] = [relativeLuminance(text), relativeLuminance(surface)].sort(
    (first, second) => second - first,
  ) as [number, number]
  return (lighter + 0.05) / (darker + 0.05)
}

describe('design tokens', () => {
  const tokens = readRootTokens()

  it('derives the shared action and indicator colours from the brand violet', () => {
    expect(tokens.get('--color-action-primary')).toBe('var(--color-brand-violet)')
    expect(tokens.get('--color-action-secondary-border')).toBe('var(--color-brand-violet)')
    expect(tokens.get('--color-badge')).toBe('var(--color-brand-violet)')
    expect(tokens.get('--color-indicator-current')).toBe('var(--color-brand-violet)')
  })

  it('keeps the focus ring on the brand pink', () => {
    expect(tokens.get('--focus-ring-color')).toBe('var(--color-brand-pink)')
  })

  it.each([
    ['--color-footer-link', '--surface-footer'],
    ['--color-footer-intro', '--surface-footer'],
    ['--color-footer-option', '--surface-footer'],
    ['--color-footer-mark', '--surface-footer'],
    ['--color-footer-copyright', '--surface-footer'],
  ])('gives %s at least 4.5:1 on %s', (textToken, surfaceToken) => {
    const surface = resolveColour(tokens.get(surfaceToken) ?? '')
    const text = resolveColour(tokens.get(textToken) ?? '', surface)

    expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the two reference text colours below 4.5:1 as drawn', () => {
    const footer = resolveColour(tokens.get('--surface-footer') ?? '')
    const panel = resolveColour(tokens.get('--surface-panel') ?? '')

    expect(tokens.get('--color-footer-legal')).toBe('rgb(255 255 255 / 38%)')
    expect(tokens.get('--color-providers-eyebrow')).toBe('var(--color-brand-violet)')
    expect(
      contrastRatio(resolveColour(tokens.get('--color-footer-legal') ?? '', footer), footer),
    ).toBeCloseTo(3.53, 1)
    expect(
      contrastRatio(resolveColour(tokens.get('--color-brand-violet') ?? ''), panel),
    ).toBeCloseTo(3.09, 1)
  })

  it('keeps every pointer target size at 24 px or more', () => {
    const targetSizes = [
      '--size-target-min',
      '--size-action',
      '--size-rail-control',
      '--size-indicator-pitch',
    ].map((name) => Number.parseFloat(tokens.get(name) ?? '0'))

    expect(targetSizes.every((size) => size >= 24)).toBe(true)
  })

  it('names no colour or surface token after a raw colour value', () => {
    const namesWithValues = [...tokens.keys()]
      .filter((name) => /^--(color|surface)-/.test(name) && !name.startsWith('--color-brand-'))
      .filter((name) => /-(violet|pink|white|black|purple|[0-9a-f]{6})$/.test(name))

    expect(namesWithValues).toEqual([])
  })
})
