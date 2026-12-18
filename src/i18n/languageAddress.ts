import type { Route } from 'next'

import { defaultLanguage, isLanguage, type Language } from './languages'

/**
 * The address prefix of a language: none for the default language, `/fi`
 * for Finnish.
 */
export function languagePrefix(language: Language): string {
  return language === defaultLanguage ? '' : `/${language}`
}

function firstSegment(pathname: string): string {
  return pathname.split('/')[1] ?? ''
}

/**
 * The language of an address path. A path that starts with the segment of a
 * prefixed language is in that language; any other path is in the default
 * language. `/fil` and `/finnish` are not Finnish.
 */
export function languageOfPath(pathname: string): Language {
  const segment = firstSegment(pathname)
  return isLanguage(segment) && segment !== defaultLanguage ? segment : defaultLanguage
}

/**
 * A path with each slash or backslash at its start merged into one slash.
 * A browser reads a path that starts with `//` or `/\` as an address on
 * another site, so a path from the address bar never keeps such a start.
 */
function withOneLeadingSlash(path: string): string {
  return path.replace(/^[/\\]*/, '/')
}

/**
 * The path of a page with the language prefix removed: `/fi/casino` gives
 * `/casino`, and `/fi` gives `/`. The result always starts with exactly one
 * slash, so `/fi//example.org` gives `/example.org`.
 */
export function pathWithoutLanguage(pathname: string): string {
  const language = languageOfPath(pathname)
  if (language === defaultLanguage) return withOneLeadingSlash(pathname)
  return withOneLeadingSlash(pathname.slice(languagePrefix(language).length))
}

/**
 * Whether an address resolves to the origin of the current page. The switch
 * passes the router only an address that stays on the site.
 */
export function staysOnOrigin(address: string, origin: string): boolean {
  try {
    return new URL(address, origin).origin === origin
  } catch {
    return false
  }
}

/**
 * The address of a page in a language, from its path without a language:
 * `/casino` gives `/fi/casino` in Finnish, and `/` gives `/fi`.
 */
export function pathForLanguage(pagePath: string, language: Language): string {
  const prefix = languagePrefix(language)
  if (prefix === '') return pagePath
  return pagePath === '/' ? prefix : `${prefix}${pagePath}`
}

/**
 * The typed link address of a page in a language. The routes live under the
 * language segment, and English addresses have no prefix, so the route types
 * do not hold `/`: this is the one place that names a language address as a
 * route.
 */
export function localizedRoute(pagePath: string, language: Language): Route {
  return pathForLanguage(pagePath, language) as Route
}

export type AddressParts = Readonly<{
  pathname: string
  /** The query string with its `?`, or an empty string. */
  search: string
  /** The fragment with its `#`, or an empty string. */
  hash: string
}>

/**
 * The address of the same page in another language. The whole query string
 * and the fragment stay, so state that lives in the address (filters, sort
 * order, loaded results) stays after a language change.
 */
export function addressInLanguage(address: AddressParts, language: Language): string {
  const pagePath = pathWithoutLanguage(address.pathname)
  return `${pathForLanguage(pagePath, language)}${address.search}${address.hash}`
}

/**
 * `addressInLanguage` as a typed link address, for a navigation of the
 * router.
 */
export function routeInLanguage(address: AddressParts, language: Language): Route {
  return addressInLanguage(address, language) as Route
}
