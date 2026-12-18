/** @jest-environment node */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { readRootTokens } from '@/sass/__tests__/readTokens'

import {
  colourTokens,
  fontFamilyTokens,
  fontWeightTokens,
  gradientTokens,
  namedSpaceTokens,
  radiusTokens,
  shadowTokens,
  sizeTokens,
  spaceScaleTokens,
  strokeTokens,
  surfaceTokens,
  tokenGroupsShownElsewhere,
} from '../foundations/foundationTokens'

const iconFolder = path.resolve(__dirname, '../../assets/icons')
const galleryIconFile = path.resolve(__dirname, '../../components/ui/ReferenceIcon.tsx')

/**
 * The icon files of the reference, written by hand: each line drawing, its
 * echo where it has one, and each one-layer icon.
 */
const expectedIconFiles = [
  'bell-echo.svg',
  'bell.svg',
  'calendar-check-echo.svg',
  'calendar-check-warm-echo.svg',
  'calendar-check-warm.svg',
  'calendar-check.svg',
  'casino-chip.svg',
  'check.svg',
  'chevron-down.svg',
  'chevron-right-small.svg',
  'chevron-right.svg',
  'crown-echo.svg',
  'crown.svg',
  'dice.svg',
  'flag-fi.svg',
  'flag-gb.svg',
  'flame.svg',
  'gift-echo.svg',
  'gift.svg',
  'globe.svg',
  'grid-echo.svg',
  'grid.svg',
  'menu.svg',
  'playing-card.svg',
  'reward-target-phone.svg',
  'reward-target.svg',
  'roulette-wheel-echo.svg',
  'roulette-wheel-on-light-echo.svg',
  'roulette-wheel-on-light.svg',
  'roulette-wheel.svg',
  'sparkles-echo.svg',
  'sparkles.svg',
  'star-echo.svg',
  'star-large-echo.svg',
  'star-large.svg',
  'star.svg',
  'wheel-echo.svg',
  'wheel.svg',
] as const

describe('foundation pages', () => {
  const tokens = [...readRootTokens().keys()]

  it.each([
    ['--color-', [...colourTokens.filter((token) => token.startsWith('--color-'))]],
    ['--surface-', [...surfaceTokens]],
    ['--gradient-', [...gradientTokens]],
    ['--space-', [...spaceScaleTokens, ...namedSpaceTokens]],
    ['--size-', [...sizeTokens]],
    ['--stroke-', [...strokeTokens]],
    ['--radius-', [...radiusTokens]],
    ['--shadow-', [...shadowTokens]],
    ['--font-family-', [...fontFamilyTokens]],
    ['--font-weight-', [...fontWeightTokens]],
  ])('draws every %s token, in the order of the token files', (prefix, drawn) => {
    expect(drawn).toEqual(tokens.filter((name) => name.startsWith(prefix)))
  })

  it('draws every token or names where it is shown', () => {
    const drawnPrefixes = [
      '--color-',
      '--surface-',
      '--gradient-',
      '--space-',
      '--size-',
      '--stroke-',
      '--radius-',
      '--shadow-',
      '--font-family-',
      '--font-weight-',
      ...Object.keys(tokenGroupsShownElsewhere),
    ]

    expect(
      tokens.filter((name) => !drawnPrefixes.some((prefix) => name.startsWith(prefix))),
    ).toEqual([])
  })
})

describe('icon files', () => {
  const files = readdirSync(iconFolder).filter((file) => file.endsWith('.svg'))

  it('holds each reference icon and no other file', () => {
    expect(files.sort()).toEqual([...expectedIconFiles])
  })

  it.each(expectedIconFiles)('keeps %s free of scripts, links and outside references', (file) => {
    const drawing = readFileSync(path.join(iconFolder, file), 'utf8')

    expect(drawing).toMatch(/^<svg[\s>]/)
    expect(drawing).not.toMatch(/<script|<foreignObject|<a[\s>]|\son[a-z]+\s*=|javascript:/i)
    expect(drawing).not.toMatch(/(?:xlink:)?href\s*=/i)
    expect([...drawing.matchAll(/url\(([^)]*)\)/g)].map(([, target]) => target)).toEqual(
      [...drawing.matchAll(/url\(([^)]*)\)/g)]
        .map(([, target]) => target)
        .filter((target) => target?.startsWith('#')),
    )
  })

  it('shows each icon file in the gallery', () => {
    const galleryIcon = readFileSync(galleryIconFile, 'utf8')
    const imported = [...galleryIcon.matchAll(/from '@\/assets\/icons\/([\w-]+\.svg)'/g)].map(
      ([, file]) => file,
    )

    expect(imported.sort()).toEqual([...expectedIconFiles])
  })
})
