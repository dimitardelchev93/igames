/** @jest-environment node */
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { knownNonTextContrastCases } from '../../../tests/helpers/non-text-contrast'
import { readMediaTokens, readRootTokens, resolvePixels, substituteTokens } from './readTokens'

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

  it('gives the reward box Cousine with the full header and Inter in the compact header', () => {
    const compactHeader = [...readMediaTokens()].find(([condition]) =>
      condition.includes('width <'),
    )

    expect(tokens.get('--font-family-reward')).toBe('var(--font-cousine), monospace')
    expect(compactHeader?.[1].get('--font-family-reward')).toBe('var(--font-family-interface)')
  })

  it('scales the promotion line, radius and heading gap by 21 / 17', () => {
    expect(resolvePixels('var(--stroke-promotion)', tokens)).toBeCloseTo(1.235, 3)
    expect(resolvePixels('var(--radius-promotion)', tokens)).toBeCloseTo(14.824, 3)
    expect(resolvePixels('var(--space-promotion-heading-gap)', tokens)).toBeCloseTo(6.176, 2)
  })

  it.each(knownNonTextContrastCases)('measures the $name at $ratio:1', (knownCase) => {
    const colour = (token: string, surface?: Rgb) => {
      let value = substituteTokens(`var(${token})`, tokens)
      while (value.startsWith('(') && value.endsWith(')')) {
        value = value.slice(1, -1)
      }
      return resolveColour(value, surface)
    }
    const palette = readFileSync(path.resolve(__dirname, '../_colors.scss'), 'utf8')
    const categoryStrip = resolveColour(
      /^\s*measured-strip:\s*(#[\da-f]{6}),/im.exec(palette)?.[1] ?? '',
    )
    const surfaces: Record<string, readonly [Rgb, Rgb]> = {
      chip: [colour('--color-chip-border'), categoryStrip],
      field: [colour('--color-field-border', colour('--surface-field')), colour('--surface-field')],
      progress: [
        colour('--color-progress-fill-end'),
        colour('--color-progress-track', colour('--surface-header')),
      ],
      tick: [
        colour('--color-brand-violet'),
        colour('--surface-language-option-current', colour('--surface-footer')),
      ],
    }
    const [foreground, background] = surfaces[knownCase.name.split(' ')[0] ?? ''] ?? []
    const hex = (rgb: Rgb | undefined) =>
      `#${(rgb ?? []).map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`

    expect(hex(foreground)).toBe(knownCase.foreground)
    expect(hex(background)).toBe(knownCase.background)
    expect(contrastRatio(foreground ?? [0, 0, 0], background ?? [0, 0, 0])).toBeCloseTo(
      knownCase.ratio,
      1,
    )
    expect(knownCase.ratio).toBeLessThan(3)
  })

  it('names no colour or surface token after a raw colour value', () => {
    const namesWithValues = [...tokens.keys()]
      .filter((name) => /^--(color|surface)-/.test(name) && !name.startsWith('--color-brand-'))
      .filter((name) => /-(violet|pink|white|black|purple|[0-9a-f]{6})$/.test(name))

    expect(namesWithValues).toEqual([])
  })
})
