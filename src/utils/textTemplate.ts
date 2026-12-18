import type { Language } from '@/i18n/languages'

/**
 * A text with one form for each plural category that the two languages use.
 * English and Finnish both have `one` and `other`.
 */
export type PluralForms = Readonly<{ one: string; other: string }>

/**
 * Puts values into the `{name}` places of a dictionary text. A place with no
 * value stays as it is, so a missing value shows in a test, not as "undefined".
 */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (place, name: string) =>
    name in values ? String(values[name]) : place,
  )
}

/** The form of a counted text by the plural rules of the language, with its count. */
export function countedText(forms: PluralForms, count: number, language: Language): string {
  const form = new Intl.PluralRules(language).select(count) === 'one' ? forms.one : forms.other
  return fillTemplate(form, { count })
}
