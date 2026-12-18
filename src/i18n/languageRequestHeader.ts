import { defaultLanguage, isLanguage, type Language } from './languages'

/**
 * The request header in which the proxy passes the language of the address
 * to the server render. Only the global not-found page reads it: that page
 * has no route parameters, because no route matched. The proxy writes the
 * header on each page request, so a value from outside does not get through
 * on a page address.
 */
export const languageRequestHeader = 'x-igames-language'

export function readRequestLanguage(value: string | null): Language {
  return isLanguage(value) ? value : defaultLanguage
}
