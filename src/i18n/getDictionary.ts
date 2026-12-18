import type { Dictionary } from './dictionary'
import { englishDictionary } from './dictionaries/en'
import { finnishDictionary } from './dictionaries/fi'
import type { Language } from './languages'

const dictionaries: Readonly<Record<Language, Dictionary>> = {
  en: englishDictionary,
  fi: finnishDictionary,
}

/**
 * The dictionary of a language. Read it in a Server Component only, and pass
 * a client component just the strings that it needs as props, so the text
 * of the other language never reaches the browser bundle of a page.
 */
export function getDictionary(language: Language): Dictionary {
  return dictionaries[language]
}
