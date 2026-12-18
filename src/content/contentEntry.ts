import type { Language } from '@/i18n/languages'

/**
 * A field that has one value for each language.
 */
export type Localized<Fields> = Readonly<Record<Language, Fields>>

/**
 * One entry of the content, in the shape a CMS returns: the fields that are
 * the same in each language (names, numbers, order) and the fields that a
 * reader reads in the page language.
 */
export type ContentEntry<Shared, Text> = Readonly<{
  shared: Shared
  localized: Localized<Text>
}>

/**
 * An entry resolved for one language: the shared fields and the fields of
 * that language in one object.
 */
export type ResolvedEntry<Entry> =
  Entry extends ContentEntry<infer Shared, infer Text> ? Shared & Text : never

export function resolveEntry<Shared, Text>(
  entry: ContentEntry<Shared, Text>,
  language: Language,
): Shared & Text {
  return { ...entry.shared, ...entry.localized[language] }
}
