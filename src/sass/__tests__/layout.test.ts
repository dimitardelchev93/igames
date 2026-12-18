/** @jest-environment node */
import { compileSass } from '../../../tests/helpers/sass'
import { readDeclarations } from './cssDeclarations'

describe('layout mixins', () => {
  it('makes a column section a content container and a wider section no container', () => {
    const css = compileSass(`
      @use 'layout';
      .column { @include layout.column-section; }
      .to-window-end { @include layout.column-to-window-end; }
      .window-wide { @include layout.window-wide; }
    `)

    expect(readDeclarations(css, '.column')).toEqual({
      'grid-column': 'content',
      container: 'content/inline-size',
    })
    expect(readDeclarations(css, '.to-window-end')).toEqual({
      'grid-column': 'content-start/window-end',
      container: 'none',
    })
    expect(readDeclarations(css, '.window-wide')).toEqual({
      'grid-column': 'window-start/window-end',
      container: 'none',
    })
  })

  it('gives a window-wide region the lines of the content column as inline padding', () => {
    const css = compileSass(`
      @use 'layout';
      .inset { @include layout.column-inset; }
      .inset-start { @include layout.column-inset-start; }
    `)
    const columnInset = 'max(var(--layout-gutter), (100% - var(--layout-content-max-width)) / 2)'

    expect(readDeclarations(css, '.inset')).toEqual({ 'padding-inline': columnInset })
    expect(readDeclarations(css, '.inset-start')).toEqual({ 'padding-inline-start': columnInset })
  })
})
