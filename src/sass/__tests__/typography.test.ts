/** @jest-environment node */
import { compileSass, readDeclarations } from './compileSass'

const typeStyleNames = [
  'page-heading',
  'action',
  'action-small',
  'navigation',
  'chip',
  'chip-selected',
  'avatar',
  'badge',
  'label-caps',
  'level-value',
  'meter',
  'promotion-label',
  'promotion-hero-title',
  'promotion-title',
  'promotion-body',
  'reward-value',
  'reward-label',
  'body',
  'filter-option',
  'article',
  'article-intro',
  'article-heading',
  'article-card-title',
  'result-count',
  'footer-heading',
  'footer-link',
  'footer-intro',
  'footer-option',
  'footer-mark',
  'providers-eyebrow',
  'providers-title',
  'fine-print',
  'licence',
  'dialog-title',
] as const

describe('type styles', () => {
  it.each(typeStyleNames)(
    'writes %s with a family, a weight and a size that zoom enlarges',
    (name) => {
      const css = compileSass(`
      @use 'typography';
      .sample { @include typography.type-style(${name}); }
    `)
      const declarations = readDeclarations(css, '.sample')

      expect(declarations['font-family']).toMatch(/^var\(--font-family-/)
      expect(declarations['font-weight']).toMatch(/^var\(--font-weight-/)
      expect(declarations['font-size']).toMatch(
        /^(\d*\.?\d+rem|var\(--font-size-[\w-]+\)|clamp\(\d*\.?\d+rem, \d*\.?\d+rem \+ \d*\.?\d+vw, \d*\.?\d+rem\))$/,
      )
      expect(declarations['line-height']).toBeDefined()
    },
  )

  it('keeps the reference values of the action and the label styles', () => {
    const css = compileSass(`
      @use 'typography';
      .action { @include typography.type-style(action); }
      .label { @include typography.type-style(label-caps); }
    `)

    expect(readDeclarations(css, '.action')).toEqual({
      'font-family': 'var(--font-family-interface)',
      'font-size': '1rem',
      'font-weight': 'var(--font-weight-bold)',
      'line-height': 'normal',
    })
    expect(readDeclarations(css, '.label')).toEqual({
      'font-family': 'var(--font-family-interface)',
      'font-size': '0.75rem',
      'font-weight': 'var(--font-weight-bold)',
      'line-height': 'normal',
      'letter-spacing': '0.12em',
      'text-transform': 'uppercase',
    })
  })

  it('keeps the reference values of the providers title', () => {
    const css = compileSass(`
      @use 'typography';
      .title { @include typography.type-style(providers-title); }
    `)

    expect(readDeclarations(css, '.title')).toEqual({
      'font-family': 'var(--font-family-body)',
      'font-size': 'clamp(1.625rem, 1.4488rem + 0.7012vw, 2.15rem)',
      'font-weight': 'var(--font-weight-black)',
      'line-height': '1',
      'letter-spacing': '-0.035em',
      'text-transform': 'uppercase',
    })
  })

  it('names every style of the map in this list', () => {
    const css = compileSass(`
      @use 'sass:map';
      @use 'typography';
      .names { content: '#{map.keys(typography.$type-styles)}'; }
    `)

    expect(readDeclarations(css, '.names').content).toBe(`"${typeStyleNames.join(', ')}"`)
  })

  it('stops the build for an unknown style', () => {
    expect(() =>
      compileSass(`
        @use 'typography';
        .sample { @include typography.type-style(headline); }
      `),
    ).toThrow('Unknown type style "headline"')
  })
})
