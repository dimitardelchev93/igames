/** @jest-environment node */
import {
  languageCookieAttributes,
  languageCookieMaxAgeSeconds,
  languageCookieName,
  readLanguageCookie,
  serializeLanguageCookie,
} from '../languageCookie'

describe('the language cookie', () => {
  it.each([
    ['en', 'en'],
    ['fi', 'fi'],
    [undefined, undefined],
    ['', undefined],
    ['FI', undefined],
    ['fi-FI', undefined],
    [' fi', undefined],
    ['sv', undefined],
    ['%66%69', undefined],
  ] as const)('reads the value %j as %j', (value, language) => {
    expect(readLanguageCookie(value)).toBe(language)
  })

  it('lasts one year on the whole site, SameSite=Lax and readable by the switch', () => {
    expect(languageCookieMaxAgeSeconds).toBe(31_536_000)
    expect(languageCookieAttributes(true)).toEqual({
      path: '/',
      sameSite: 'lax',
      maxAge: 31_536_000,
      secure: true,
      httpOnly: false,
    })
    expect(languageCookieAttributes(false).secure).toBe(false)
  })

  it('writes the same attributes in the browser form', () => {
    expect(serializeLanguageCookie('fi', true)).toBe(
      `${languageCookieName}=fi; Path=/; Max-Age=31536000; SameSite=Lax; Secure`,
    )
    expect(serializeLanguageCookie('en', false)).toBe(
      `${languageCookieName}=en; Path=/; Max-Age=31536000; SameSite=Lax`,
    )
  })
})
