/** @jest-environment node */
import { compileSass } from '../../../tests/helpers/sass'
import { readDeclarations } from './cssDeclarations'
import { readMediaTokens, readRootTokens, resolvePixels, type Tokens } from './cssTokens'

type ReferenceTextStyle = Readonly<{
  meaning: string
  family: 'Archivo' | 'Archivo Black' | 'Cousine' | 'Inter' | 'Poppins'
  weight: number
  size: number
  lineHeight: number | 'normal'
  tracking: number
  upper: boolean
  style: string
  compactHeader?: boolean
}>

/**
 * Every text style of the reference, written by hand from the reference,
 * with the named style that draws it. Sizes, line heights and tracking are
 * in px at the 1600 px reference width.
 */
const referenceTextStyles: readonly ReferenceTextStyle[] = [
  {
    meaning: 'page heading',
    family: 'Archivo',
    weight: 900,
    size: 48,
    lineHeight: 'normal',
    tracking: -1.08,
    upper: false,
    style: 'page-heading',
  },
  {
    meaning: 'promotion label',
    family: 'Archivo',
    weight: 900,
    size: 12,
    lineHeight: 'normal',
    tracking: 0,
    upper: true,
    style: 'promotion-label',
  },
  {
    meaning: 'promotion hero title',
    family: 'Archivo Black',
    weight: 400,
    size: 32,
    lineHeight: 32,
    tracking: 0,
    upper: true,
    style: 'promotion-hero-title',
  },
  {
    meaning: 'promotion title',
    family: 'Archivo Black',
    weight: 400,
    size: 22,
    lineHeight: 22,
    tracking: 0,
    upper: true,
    style: 'promotion-title',
  },
  {
    meaning: 'reward value, full header',
    family: 'Cousine',
    weight: 700,
    size: 10.88,
    lineHeight: 10.88,
    tracking: 0,
    upper: false,
    style: 'reward-value',
  },
  {
    meaning: 'reward label, full header',
    family: 'Cousine',
    weight: 700,
    size: 7.68,
    lineHeight: 7.68,
    tracking: 0.6144,
    upper: true,
    style: 'reward-label',
  },
  {
    meaning: 'header navigation link',
    family: 'Inter',
    weight: 500,
    size: 16,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'navigation',
  },
  {
    meaning: 'action label',
    family: 'Inter',
    weight: 700,
    size: 16,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'action',
  },
  {
    meaning: 'article intro paragraph',
    family: 'Inter',
    weight: 400,
    size: 14.4,
    lineHeight: 24.48,
    tracking: 0,
    upper: false,
    style: 'article-intro',
  },
  {
    meaning: 'small action label',
    family: 'Inter',
    weight: 700,
    size: 14,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'action-small',
  },
  {
    meaning: 'chip label',
    family: 'Inter',
    weight: 700,
    size: 13.12,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'chip',
  },
  {
    meaning: 'level value',
    family: 'Inter',
    weight: 700,
    size: 12.48,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'level-value',
  },
  {
    meaning: 'promotion body',
    family: 'Inter',
    weight: 400,
    size: 12,
    lineHeight: 16.8,
    tracking: 0,
    upper: false,
    style: 'promotion-body',
  },
  {
    meaning: 'capital label',
    family: 'Inter',
    weight: 700,
    size: 12,
    lineHeight: 'normal',
    tracking: 1.44,
    upper: true,
    style: 'label-caps',
  },
  {
    meaning: 'progress meter',
    family: 'Inter',
    weight: 400,
    size: 10.88,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'meter',
  },
  {
    meaning: 'reward value, compact header',
    family: 'Inter',
    weight: 700,
    size: 10.88,
    lineHeight: 10.88,
    tracking: 0,
    upper: false,
    style: 'reward-value',
    compactHeader: true,
  },
  {
    meaning: 'badge count',
    family: 'Inter',
    weight: 900,
    size: 9.92,
    lineHeight: 9.92,
    tracking: 0,
    upper: false,
    style: 'badge',
  },
  {
    meaning: 'reward label, compact header',
    family: 'Inter',
    weight: 700,
    size: 7.68,
    lineHeight: 7.68,
    tracking: 0.6144,
    upper: true,
    style: 'reward-label',
    compactHeader: true,
  },
  {
    meaning: 'article card title',
    family: 'Poppins',
    weight: 800,
    size: 43.2,
    lineHeight: 'normal',
    tracking: -1.08,
    upper: false,
    style: 'article-card-title',
  },
  {
    meaning: 'providers title',
    family: 'Poppins',
    weight: 900,
    size: 34.4,
    lineHeight: 34.4,
    tracking: -1.204,
    upper: true,
    style: 'providers-title',
  },
  {
    meaning: 'article heading',
    family: 'Poppins',
    weight: 900,
    size: 32,
    lineHeight: 44.8,
    tracking: -1.76,
    upper: false,
    style: 'article-heading',
  },
  {
    meaning: 'result count',
    family: 'Poppins',
    weight: 400,
    size: 16.8,
    lineHeight: 26.04,
    tracking: 0,
    upper: false,
    style: 'result-count',
  },
  {
    meaning: 'body text',
    family: 'Poppins',
    weight: 400,
    size: 16,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'body',
  },
  {
    meaning: 'providers eyebrow',
    family: 'Poppins',
    weight: 800,
    size: 16,
    lineHeight: 'normal',
    tracking: 2.24,
    upper: true,
    style: 'providers-eyebrow',
  },
  {
    meaning: 'article paragraph',
    family: 'Poppins',
    weight: 400,
    size: 14.4,
    lineHeight: 24.48,
    tracking: 0,
    upper: false,
    style: 'article',
  },
  {
    meaning: 'filter option',
    family: 'Poppins',
    weight: 500,
    size: 14.4,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'filter-option',
  },
  {
    meaning: 'footer intro',
    family: 'Poppins',
    weight: 400,
    size: 13.44,
    lineHeight: 22.848,
    tracking: 0,
    upper: false,
    style: 'footer-intro',
  },
  {
    meaning: 'selected chip label',
    family: 'Poppins',
    weight: 700,
    size: 13.12,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'chip-selected',
  },
  {
    meaning: 'footer column heading',
    family: 'Poppins',
    weight: 800,
    size: 11.84,
    lineHeight: 'normal',
    tracking: 1.4208,
    upper: true,
    style: 'footer-heading',
  },
  {
    meaning: 'licence text',
    family: 'Poppins',
    weight: 400,
    size: 11.2,
    lineHeight: 18.48,
    tracking: 0,
    upper: false,
    style: 'licence',
  },
  {
    meaning: 'copyright line',
    family: 'Poppins',
    weight: 400,
    size: 11.2,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'fine-print',
  },
  {
    meaning: 'footer mark',
    family: 'Poppins',
    weight: 800,
    size: 10.88,
    lineHeight: 'normal',
    tracking: 0,
    upper: false,
    style: 'footer-mark',
  },
]

/**
 * The one reference text style that no named style draws, with the reason.
 */
const referenceTextStylesDrawnOtherwise = [
  { meaning: 'language flags, bold 16 px', drawnBy: 'the flag icons of the language rows' },
] as const

const fontVariableFamilies: Record<string, ReferenceTextStyle['family']> = {
  '--font-archivo': 'Archivo',
  '--font-archivo-black': 'Archivo Black',
  '--font-cousine': 'Cousine',
  '--font-inter': 'Inter',
  '--font-poppins': 'Poppins',
}

function familyOf(value: string, tokens: Tokens): string | undefined {
  let resolved = value
  for (let depth = 0; depth < 5; depth++) {
    const fontVariable = /^var\((--font-[a-z-]+)\)/.exec(resolved)?.[1]
    if (!fontVariable) {
      return undefined
    }
    const family = fontVariableFamilies[fontVariable]
    if (family) {
      return family
    }
    resolved = tokens.get(fontVariable) ?? ''
  }
  return undefined
}

function roundLength(value: number | 'normal'): number | 'normal' {
  return value === 'normal' ? value : Math.round(value * 100) / 100
}

describe('type coverage', () => {
  const rootTokens = readRootTokens()
  const compactTokens = [...readMediaTokens()].find(([condition]) =>
    condition.includes('width <'),
  )?.[1]

  it('has 33 reference styles: 32 named and one drawn otherwise', () => {
    expect(referenceTextStyles).toHaveLength(32)
    expect(referenceTextStylesDrawnOtherwise).toHaveLength(1)
  })

  it.each(referenceTextStyles)('draws the $meaning with $style', (reference) => {
    const tokens = new Map([
      ...rootTokens,
      ...(reference.compactHeader ? (compactTokens ?? []) : []),
    ])
    const css = compileSass(`
      @use 'typography';
      .sample { @include typography.type-style(${reference.style}); }
    `)
    const declarations = readDeclarations(css, '.sample')
    const size = resolvePixels(declarations['font-size'] ?? '', tokens)
    const lineHeight = declarations['line-height'] ?? ''

    expect(familyOf(declarations['font-family'] ?? '', tokens)).toBe(reference.family)
    expect(resolvePixels(declarations['font-weight'] ?? '', tokens)).toBe(reference.weight)
    expect(size).toBeCloseTo(reference.size, 2)
    const drawnLineHeight =
      lineHeight === 'normal'
        ? 'normal'
        : resolvePixels(/\d$/.test(lineHeight) ? `${lineHeight}em` : lineHeight, tokens, {
            fontSize: size,
          })
    expect(roundLength(drawnLineHeight)).toBe(roundLength(reference.lineHeight))
    expect(
      resolvePixels(declarations['letter-spacing'] ?? '0px', tokens, { fontSize: size }),
    ).toBeCloseTo(reference.tracking, 2)
    expect(declarations['text-transform'] === 'uppercase').toBe(reference.upper)
  })
})
