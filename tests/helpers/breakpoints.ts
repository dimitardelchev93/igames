import path from 'node:path'

import { compileString, SassMap, SassNumber, SassString, sassFalse, sassNull, sassTrue } from 'sass'
import type { Value } from 'sass'

/**
 * The breakpoint list for the tests, read from `src/sass/_breakpoints.scss`,
 * the only place that holds a breakpoint. The test runners compile the Sass
 * module with the installed Sass package; nothing of this file reaches the
 * browser bundle.
 */
export type MediaBreakpoint = Readonly<{
  name: string
  width: number
  query: 'media'
  provisional: boolean
}>

export type ContainerBreakpoint = Readonly<{
  name: string
  width: number
  query: 'container'
  container: string
  provisional: boolean
}>

export type Breakpoint = MediaBreakpoint | ContainerBreakpoint

export type BreakpointList = Readonly<{
  breakpoints: readonly Breakpoint[]
  /** `$content-container`: the query container of each column section. */
  contentContainer: string
}>

/**
 * Each schema fault starts with these words. The browser bundle check
 * searches the build output for them.
 */
export const breakpointSchemaFault = 'Breakpoint list schema'

export const defaultSassFolder = path.resolve(__dirname, '../../src/sass')

const knownKeys = ['width', 'query', 'container', 'provisional'] as const
const cssName = /^[a-z][a-z0-9-]*$/

class BreakpointSchemaError extends Error {
  constructor(where: string, problem: string) {
    super(`${breakpointSchemaFault}: ${where} ${problem} (src/sass/_breakpoints.scss).`)
    this.name = 'BreakpointSchemaError'
  }
}

function describeValue(value: Value): string {
  return value.toString()
}

function readName(value: Value, where: string): string {
  if (!(value instanceof SassString) || !cssName.test(value.text)) {
    throw new BreakpointSchemaError(
      where,
      `has the name ${describeValue(value)}; a name is lowercase letters, digits and hyphens`,
    )
  }
  return value.text
}

function readWidth(value: Value | undefined, where: string): number {
  const isWholePx =
    value instanceof SassNumber &&
    value.numeratorUnits.size === 1 &&
    value.numeratorUnits.get(0) === 'px' &&
    value.denominatorUnits.size === 0 &&
    Number.isInteger(value.value) &&
    value.value > 0
  if (!isWholePx) {
    throw new BreakpointSchemaError(
      where,
      `has width ${value ? describeValue(value) : '(missing)'}; it must be a positive whole number of px`,
    )
  }
  return value.value
}

function readQuery(value: Value | undefined, where: string): 'media' | 'container' {
  if (value instanceof SassString && (value.text === 'media' || value.text === 'container')) {
    return value.text
  }
  throw new BreakpointSchemaError(
    where,
    `has query ${value ? describeValue(value) : '(missing)'}; it must be media or container`,
  )
}

function readProvisional(value: Value | undefined, where: string): boolean {
  if (value === sassTrue || value === sassFalse) {
    return value.isTruthy
  }
  throw new BreakpointSchemaError(
    where,
    `has provisional ${value ? describeValue(value) : '(missing)'}; it must be true or false`,
  )
}

function readEntry(nameValue: Value, entryValue: Value): Breakpoint {
  const name = readName(nameValue, `the entry ${describeValue(nameValue)}`)
  const where = `the entry "${name}"`
  if (!(entryValue instanceof SassMap)) {
    throw new BreakpointSchemaError(where, 'is not a map')
  }
  const fields = new Map<string, Value>()
  for (const [key, value] of entryValue.contents) {
    const keyText = key instanceof SassString ? key.text : describeValue(key)
    if (!(knownKeys as readonly string[]).includes(keyText)) {
      throw new BreakpointSchemaError(
        where,
        `has the unknown key "${keyText}"; known keys: ${knownKeys.join(', ')}`,
      )
    }
    fields.set(keyText, value)
  }
  const width = readWidth(fields.get('width'), where)
  const query = readQuery(fields.get('query'), where)
  const provisional = readProvisional(fields.get('provisional'), where)
  const container = fields.get('container')
  if (query === 'media') {
    if (container !== undefined) {
      throw new BreakpointSchemaError(where, 'is a media query and must have no container')
    }
    return { name, width, query, provisional }
  }
  if (!(container instanceof SassString) || !cssName.test(container.text)) {
    throw new BreakpointSchemaError(
      where,
      `is a container query and needs a container name, not ${container ? describeValue(container) : '(missing)'}`,
    )
  }
  return { name, width, query, container: container.text, provisional }
}

/**
 * Validates the compiled Sass values of the list and returns them typed. A
 * fault throws an error that names the entry.
 */
function parseBreakpointList(list: Value, contentContainer: Value): BreakpointList {
  if (!(list instanceof SassMap) || list.contents.size === 0) {
    throw new BreakpointSchemaError('$breakpoints', 'must be a map with at least one entry')
  }
  if (!(contentContainer instanceof SassString) || !cssName.test(contentContainer.text)) {
    throw new BreakpointSchemaError(
      '$content-container',
      `is ${describeValue(contentContainer)}; it must be a container name`,
    )
  }
  const breakpoints = [...list.contents].map(([name, entry]) => readEntry(name, entry))
  const names = breakpoints.map(({ name }) => name)
  const repeated = names.find((name, index) => names.indexOf(name) !== index)
  if (repeated) {
    throw new BreakpointSchemaError(`the entry "${repeated}"`, 'is in the list more than once')
  }
  return { breakpoints, contentContainer: contentContainer.text }
}

/**
 * Compiles the `breakpoints` Sass module from a folder and returns its list.
 * Tests pass a folder with a changed copy; each other caller uses
 * `readBreakpoints`.
 */
export function readBreakpointList(sassFolder: string = defaultSassFolder): BreakpointList {
  let result: BreakpointList | undefined
  compileString(
    `@use 'breakpoints';
     $-captured: capture-breakpoints(breakpoints.$breakpoints, breakpoints.$content-container);`,
    {
      loadPaths: [sassFolder],
      functions: {
        'capture-breakpoints($list, $content-container)': ([list, contentContainer]) => {
          if (!list || !contentContainer) {
            throw new BreakpointSchemaError('the reader', 'got no list')
          }
          result = parseBreakpointList(list, contentContainer)
          return sassNull
        },
      },
    },
  )
  if (!result) {
    throw new BreakpointSchemaError('the reader', 'got no list')
  }
  return result
}

let cachedList: BreakpointList | undefined

/**
 * The breakpoint list of the project, compiled once for each test worker
 * (Playwright) or test file (Jest).
 */
export function readBreakpoints(): BreakpointList {
  cachedList ??= readBreakpointList()
  return cachedList
}

export function isMediaBreakpoint(breakpoint: Breakpoint): breakpoint is MediaBreakpoint {
  return breakpoint.query === 'media'
}

export function isContainerBreakpoint(breakpoint: Breakpoint): breakpoint is ContainerBreakpoint {
  return breakpoint.query === 'container'
}

export function readMediaBreakpoints(): MediaBreakpoint[] {
  return readBreakpoints().breakpoints.filter(isMediaBreakpoint)
}

export function readContainerBreakpoints(): ContainerBreakpoint[] {
  return readBreakpoints().breakpoints.filter(isContainerBreakpoint)
}
