import { isLanguage, type Language } from './languages'

/**
 * The cookie that remembers the last language choice. It has one purpose: a
 * later first visit to `/` with a Finnish choice goes to `/fi`. It holds only
 * a language code: no session value and no identifier. It is not HttpOnly,
 * because the switch writes it in the browser at the click.
 */
export const languageCookieName = 'igames-language'

export const languageCookieMaxAgeSeconds = 60 * 60 * 24 * 365

export type LanguageCookieAttributes = Readonly<{
  path: '/'
  sameSite: 'lax'
  maxAge: number
  secure: boolean
  httpOnly: false
}>

export function languageCookieAttributes(secure: boolean): LanguageCookieAttributes {
  return {
    path: '/',
    sameSite: 'lax',
    maxAge: languageCookieMaxAgeSeconds,
    secure,
    httpOnly: false,
  }
}

/**
 * The language of a cookie value, or undefined for an absent or invalid
 * value. Only an exact language code counts.
 */
export function readLanguageCookie(value: string | undefined): Language | undefined {
  return isLanguage(value) ? value : undefined
}

/**
 * The cookie as `document.cookie` takes it, with the same attributes that
 * the server sets.
 */
export function serializeLanguageCookie(language: Language, secure: boolean): string {
  const attributes = languageCookieAttributes(secure)
  return [
    `${languageCookieName}=${language}`,
    `Path=${attributes.path}`,
    `Max-Age=${attributes.maxAge}`,
    'SameSite=Lax',
    ...(attributes.secure ? ['Secure'] : []),
  ].join('; ')
}
