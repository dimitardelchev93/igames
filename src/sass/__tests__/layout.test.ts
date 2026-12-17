/** @jest-environment node */
import { compileSass, readDeclarations } from './compileSass'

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
})
