/**
 * A class name, or a value that adds no class: a condition that did not
 * hold, an optional class that was not given, or an empty string.
 */
export type ClassNamePart = string | false | null | undefined

/**
 * The value of a `class` attribute: each part that is a non-empty string, in
 * the given order, separated by one space.
 */
export function joinClassNames(...parts: ReadonlyArray<ClassNamePart>): string {
  return parts.filter(Boolean).join(' ')
}
