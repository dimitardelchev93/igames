/** @jest-environment node */
import { breakpoints, contentContainerName } from '@/config/breakpoints'

import { compileSass, readDeclarations } from './compileSass'

function readSassBreakpoints() {
  const css = compileSass(`
    @use 'sass:map';
    @use 'breakpoints';

    .content-container { name: breakpoints.$content-container; }
    @each $name, $breakpoint in breakpoints.$breakpoints {
      .#{$name} {
        width: map.get($breakpoint, width);
        query: map.get($breakpoint, query);
        @if map.has-key($breakpoint, container) {
          container: map.get($breakpoint, container);
        } @else {
          container: none;
        }
        provisional: map.get($breakpoint, provisional);
      }
    }
  `)
  const names = [...css.matchAll(/^\.([a-z0-9-]+) \{/gm)]
    .map((match) => match[1] ?? '')
    .filter((name) => name !== 'content-container')
  return {
    contentContainer: readDeclarations(css, '.content-container').name,
    breakpoints: names.map((name) => {
      const declarations = readDeclarations(css, `.${name}`)
      return {
        name,
        width: declarations.width,
        query: declarations.query,
        container: declarations.container,
        provisional: declarations.provisional,
      }
    }),
  }
}

describe('breakpoint list', () => {
  it('has the same entries in the Sass module and in the TypeScript list', () => {
    const sass = readSassBreakpoints()

    expect(sass.contentContainer).toBe(contentContainerName)
    expect(sass.breakpoints).toEqual(
      breakpoints.map((breakpoint) => ({
        name: breakpoint.name,
        width: `${breakpoint.width}px`,
        query: breakpoint.query,
        container: 'container' in breakpoint ? breakpoint.container : 'none',
        provisional: String(breakpoint.provisional),
      })),
    )
  })

  it('writes media and container queries at the breakpoint width', () => {
    const css = compileSass(`
      @use 'breakpoints';
      .a { @include breakpoints.media-up(header-full) { color: red; } }
      .b { @include breakpoints.media-down(header-full) { color: red; } }
      .c { @include breakpoints.container-up(filters-sidebar) { color: red; } }
      .d { @include breakpoints.container-down(grid-4-columns) { color: red; } }
    `)

    expect(css).toContain('@media (width >= 1100px)')
    expect(css).toContain('@media (width < 1100px)')
    expect(css).toContain('@container content (width >= 980px)')
    expect(css).toContain('@container game-grid (width < 560px)')
  })

  it('stops the build for an unknown name or the wrong query type', () => {
    expect(() =>
      compileSass(
        `@use 'breakpoints'; .a { @include breakpoints.media-up(tablet) { color: red; } }`,
      ),
    ).toThrow('Unknown breakpoint "tablet"')
    expect(() =>
      compileSass(
        `@use 'breakpoints'; .a { @include breakpoints.media-up(filters-sidebar) { color: red; } }`,
      ),
    ).toThrow('is a container query, not a media query')
  })
})
