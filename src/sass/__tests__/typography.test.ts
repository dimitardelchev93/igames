/** @jest-environment node */
import { compileSass, readDeclarations } from './compileSass'

const typeStyleNames = [
  'action',
  'action-small',
  'navigation',
  'chip',
  'chip-selected',
  'badge',
  'label-caps',
  'level-value',
  'meter',
  'promotion-label',
  'promotion-title',
  'body',
  'filter-option',
  'article',
  'footer-heading',
  'footer-link',
  'footer-intro',
  'footer-option',
  'footer-mark',
  'providers-eyebrow',
  'providers-title',
  'fine-print',
  'dialog-title',
] as const

describe('type styles', () => {
  it.each(typeStyleNames)('writes %s with a family, a weight and a size in rem', (name) => {
    const css = compileSass(`
      @use 'typography';
      .sample { @include typography.type-style(${name}); }
    `)
    const declarations = readDeclarations(css, '.sample')

    expect(declarations['font-family']).toMatch(/^var\(--font-family-/)
    expect(declarations['font-weight']).toMatch(/^var\(--font-weight-/)
    expect(declarations['font-size']).toMatch(/^\d+(\.\d+)?rem$/)
    expect(declarations['line-height']).toBeDefined()
  })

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
      'font-size': '2.15rem',
      'font-weight': 'var(--font-weight-black)',
      'line-height': '1',
      'letter-spacing': '-0.035em',
      'text-transform': 'uppercase',
    })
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
