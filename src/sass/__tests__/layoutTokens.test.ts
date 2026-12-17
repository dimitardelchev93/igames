/** @jest-environment node */
import { compileSass } from './compileSass'
import { evaluateClamp } from './evaluateClamp'

function readLayoutTokens(): Map<string, string> {
  const css = compileSass(`@use 'tokens';`)
  const topLevelRootRules = [...css.matchAll(/^:root \{([^}]*)\}/gm)].map(([, body = '']) => body)
  return new Map(
    [...topLevelRootRules.join('\n').matchAll(/(--layout-[\w-]+):\s*([^;]+);/g)].map(
      ([, name = '', value = '']) => [name, value.trim().replace(/\s+/g, ' ')],
    ),
  )
}

const tokens = readLayoutTokens()

function valueAt(name: string, width: number): number {
  const value = tokens.get(name)
  if (value === undefined) {
    throw new Error(`No token ${name}`)
  }
  return value.startsWith('clamp(') ? evaluateClamp(value, width) : Number.parseFloat(value)
}

describe('layout tokens of the page regions', () => {
  it.each([
    ['--layout-promotions-padding-block-start', 16, 26],
    ['--layout-promotions-padding-block-end', 24, 32],
    ['--layout-categories-padding-block-start', 14.4, 14.4],
    ['--layout-categories-padding-block-end', 15.4, 15.4],
    ['--layout-catalogue-padding-block-start', 16, 24],
    ['--layout-catalogue-padding-block-end', 16, 20.15],
    ['--layout-catalogue-heading-gap', 24, 40],
    ['--layout-catalogue-toolbar-gap', 16, 16],
    ['--layout-footer-area-gap', 40, 80],
    ['--layout-footer-providers-gap', 32, 48.4],
    ['--layout-footer-padding-block-start', 40, 56],
    ['--layout-article-divider-gap', 64, 120],
  ])('gives %s %d px at 402 px and %d px at 1600 px', (name, atPhone, atDesktop) => {
    expect(valueAt(name, 402)).toBeCloseTo(atPhone, 2)
    expect(valueAt(name, 1600)).toBeCloseTo(atDesktop, 2)
    expect(valueAt(name, 280)).toBeCloseTo(atPhone, 2)
    expect(valueAt(name, 3840)).toBeCloseTo(atDesktop, 2)
  })

  it('keeps the categories padding fixed, as drawn', () => {
    expect(tokens.get('--layout-categories-padding-block-start')).toBe('14.4px')
    expect(tokens.get('--layout-categories-padding-block-end')).toBe('15.4px')
  })

  it('grows the sidebar from 224 px to 271.21 px with the content container', () => {
    const sidebarWidth = tokens.get('--layout-sidebar-width') ?? ''

    expect(sidebarWidth).toContain('cqi')
    expect(valueAt('--layout-sidebar-width', 980)).toBeCloseTo(224, 2)
    expect(valueAt('--layout-sidebar-width', 1280)).toBeCloseTo(271.21, 2)
    expect(valueAt('--layout-sidebar-width', 1600)).toBe(271.21)
  })

  it('grows the sidebar gap from 24 px to 40 px with the content container', () => {
    expect(tokens.get('--layout-sidebar-gap')).toContain('cqi')
    expect(valueAt('--layout-sidebar-gap', 980)).toBeCloseTo(24, 2)
    expect(valueAt('--layout-sidebar-gap', 1280)).toBeCloseTo(40, 2)
  })

  it('keeps the content column at 1280 px', () => {
    expect(tokens.get('--layout-content-max-width')).toBe('1280px')
  })
})
