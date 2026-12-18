/**
 * The languages of the site. English has no prefix in the address and is the
 * language of a first visit; Finnish is the same path after `/fi`.
 */
export const languages = ['en', 'fi'] as const

export type Language = (typeof languages)[number]

export const defaultLanguage: Language = 'en'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (languages as readonly string[]).includes(value)
}

/**
 * The name of each language in that language. A switch shows each name the
 * same way in both languages, so the names are not dictionary text.
 */
export const languageNames: Readonly<Record<Language, string>> = {
  en: 'English',
  fi: 'Suomi',
}
