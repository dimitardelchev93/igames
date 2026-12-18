/** @jest-environment node */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import {
  breakpointSchemaFault,
  readBreakpointList,
  readBreakpoints,
  type Breakpoint,
  type BreakpointList,
} from '../../../tests/helpers/breakpoints'
import { compileSass, projectSassFolder } from '../../../tests/helpers/sass'

const realSource = readFileSync(path.join(projectSassFolder, '_breakpoints.scss'), 'utf8')
const temporaryFolders: string[] = []

afterEach(() => {
  for (const folder of temporaryFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true })
  }
})

/**
 * Writes a `_breakpoints.scss` module into a new temporary folder and returns
 * the folder, so a test can read a changed list without touching the real one.
 */
function writeModule(source: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'breakpoints-'))
  temporaryFolders.push(folder)
  writeFileSync(path.join(folder, '_breakpoints.scss'), source)
  return folder
}

/**
 * A small list in the shape of the real one, with one media and one
 * container entry. The schema tests change one part of it at a time.
 */
function sampleList({
  media = 'width: 800px, query: media, provisional: true',
  container = 'width: 300px, query: container, container: panel, provisional: false',
  contentContainer = 'panel',
} = {}): string {
  return `$content-container: ${contentContainer};
$breakpoints: (
  wide: (${media}),
  narrow-panel: (${container}),
);`
}

function changeWidthOf(source: string, name: string, change: (width: number) => number): string {
  const entry = new RegExp(`(\\n  ${name}: \\(\\n    width: )(\\d+)px`)
  const match = entry.exec(source)
  if (!match?.[2]) {
    throw new Error(`No entry ${name} in the Sass list`)
  }
  return source.replace(entry, `$1${change(Number(match[2]))}px`)
}

/**
 * The query text that each mixin emits for each entry, read from compiled
 * CSS. Keys are `<mixin> <name>`.
 */
function readEmittedQueries(sassFolder: string, list: BreakpointList): Map<string, string> {
  const rules = list.breakpoints.flatMap(({ name, query }) =>
    (query === 'media' ? ['media-up', 'media-down'] : ['container-up', 'container-down']).map(
      (mixin) => `.${mixin}--${name} { @include breakpoints.${mixin}(${name}) { color: red; } }`,
    ),
  )
  const css = compileSass(`@use 'breakpoints';\n${rules.join('\n')}`, [sassFolder])
  const queries = new Map<string, string>()
  for (const match of css.matchAll(
    /^(@(?:media|container) [^{]+) \{\n {2}\.([a-z-]+)--([a-z0-9-]+) \{/gm,
  )) {
    queries.set(`${match[2]} ${match[3]}`, match[1] ?? '')
  }
  return queries
}

function expectedQueries(breakpoint: Breakpoint): Map<string, string> {
  const { name, width } = breakpoint
  return breakpoint.query === 'media'
    ? new Map([
        [`media-up ${name}`, `@media (width >= ${width}px)`],
        [`media-down ${name}`, `@media (width < ${width}px)`],
      ])
    : new Map([
        [`container-up ${name}`, `@container ${breakpoint.container} (width >= ${width}px)`],
        [`container-down ${name}`, `@container ${breakpoint.container} (width < ${width}px)`],
      ])
}

function allExpectedQueries(list: BreakpointList): Map<string, string> {
  return new Map(list.breakpoints.flatMap((breakpoint) => [...expectedQueries(breakpoint)]))
}

describe('breakpoint list reader', () => {
  it('reads the project list from src/sass/_breakpoints.scss, the folder that both runners use', () => {
    expect(projectSassFolder).toBe(path.resolve(__dirname, '..'))
    expect(readBreakpoints()).toEqual(readBreakpointList(projectSassFolder))
    expect(readBreakpoints().breakpoints.length).toBeGreaterThan(0)
  })

  it('returns typed entries of a valid list', () => {
    expect(readBreakpointList(writeModule(sampleList()))).toEqual({
      contentContainer: 'panel',
      breakpoints: [
        { name: 'wide', width: 800, query: 'media', provisional: true },
        {
          name: 'narrow-panel',
          width: 300,
          query: 'container',
          container: 'panel',
          provisional: false,
        },
      ],
    })
  })

  it.each([
    [
      'an unknown key',
      { media: 'width: 800px, query: media, provisional: true, colour: red' },
      'the entry "wide" has the unknown key "colour"',
    ],
    [
      'a width in another unit',
      { media: 'width: 50rem, query: media, provisional: true' },
      'the entry "wide" has width 50rem; it must be a positive whole number of px',
    ],
    [
      'a width that is not whole',
      { media: 'width: 800.5px, query: media, provisional: true' },
      'the entry "wide" has width 800.5px',
    ],
    [
      'a width that is not positive',
      { media: 'width: 0px, query: media, provisional: true' },
      'the entry "wide" has width 0px',
    ],
    [
      'a missing width',
      { media: 'query: media, provisional: true' },
      'the entry "wide" has width (missing)',
    ],
    [
      'an unknown query type',
      { media: 'width: 800px, query: viewport, provisional: true' },
      'the entry "wide" has query viewport; it must be media or container',
    ],
    [
      'a container on a media query',
      { media: 'width: 800px, query: media, container: panel, provisional: true' },
      'the entry "wide" is a media query and must have no container',
    ],
    [
      'a container query with no container',
      { container: 'width: 300px, query: container, provisional: false' },
      'the entry "narrow-panel" is a container query and needs a container name, not (missing)',
    ],
    [
      'a provisional mark that is not a boolean',
      { media: 'width: 800px, query: media, provisional: yes' },
      'the entry "wide" has provisional yes; it must be true or false',
    ],
    [
      'a content container that is not a name',
      { contentContainer: '12px' },
      '$content-container is 12px; it must be a container name',
    ],
  ])('stops with a message that names the entry for %s', (_fault, change, message) => {
    const folder = writeModule(sampleList(change))

    expect(() => readBreakpointList(folder)).toThrow(`${breakpointSchemaFault}: ${message}`)
  })

  it('stops for an entry that is not a map and for a name that is not a CSS name', () => {
    expect(() =>
      readBreakpointList(writeModule(`$content-container: panel;\n$breakpoints: (wide: 800px);`)),
    ).toThrow(`${breakpointSchemaFault}: the entry "wide" is not a map`)
    expect(() =>
      readBreakpointList(
        writeModule(
          `$content-container: panel;\n$breakpoints: ("Wide one": (width: 800px, query: media, provisional: true));`,
        ),
      ),
    ).toThrow(`${breakpointSchemaFault}: the entry "Wide one" has the name "Wide one"`)
  })

  it('stops for a name that is in the list twice', () => {
    const folder = writeModule(sampleList().replace('narrow-panel: (', 'wide: ('))

    expect(() => readBreakpointList(folder)).toThrow('Duplicate key')
  })
})

describe('breakpoint mixins', () => {
  it('emit the query of each entry at its width and container', () => {
    const list = readBreakpoints()

    expect(readEmittedQueries(projectSassFolder, list)).toEqual(allExpectedQueries(list))
  })

  it('fail the emitted query check when a mixin changes', () => {
    const changedMixin = realSource.replace('@media (width >= #{', '@media (width > #{')
    expect(changedMixin).not.toBe(realSource)
    const folder = writeModule(changedMixin)
    const list = readBreakpointList(folder)

    expect(readEmittedQueries(folder, list)).not.toEqual(allExpectedQueries(list))
  })

  it('keep the two 600 px rules independent: a change of one changes only its own queries', () => {
    const list = readBreakpoints()
    const folder = writeModule(changeWidthOf(realSource, 'filters-drawer', (width) => width + 40))
    const changed = readBreakpointList(folder)
    const before = readEmittedQueries(projectSassFolder, list)
    const after = readEmittedQueries(folder, changed)

    const changedKeys = [...after.keys()].filter((key) => after.get(key) !== before.get(key))
    expect(changedKeys).toEqual(['media-up filters-drawer', 'media-down filters-drawer'])
    expect(after.get('media-up header-compact-actions')).toBe(
      before.get('media-up header-compact-actions'),
    )
  })

  it('stop the build for an unknown name or the wrong query type', () => {
    const [media] = readBreakpoints().breakpoints.filter((entry) => entry.query === 'media')
    const [container] = readBreakpoints().breakpoints.filter((entry) => entry.query === 'container')

    expect(() =>
      compileSass(
        `@use 'breakpoints'; .a { @include breakpoints.media-up(tablet) { color: red; } }`,
      ),
    ).toThrow('Unknown breakpoint "tablet"')
    expect(() =>
      compileSass(
        `@use 'breakpoints'; .a { @include breakpoints.media-up(${container?.name}) { color: red; } }`,
      ),
    ).toThrow('is a container query, not a media query')
    expect(() =>
      compileSass(
        `@use 'breakpoints'; .a { @include breakpoints.container-up(${media?.name}) { color: red; } }`,
      ),
    ).toThrow('is a media query, not a container query')
  })
})
