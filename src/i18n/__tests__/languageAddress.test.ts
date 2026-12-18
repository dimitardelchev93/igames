/** @jest-environment node */
import {
  addressInLanguage,
  languageOfPath,
  languagePrefix,
  pathForLanguage,
  pathWithoutLanguage,
  staysOnOrigin,
} from '../languageAddress'

describe('languageOfPath', () => {
  it.each([
    ['/', 'en'],
    ['/casino', 'en'],
    ['/fi', 'fi'],
    ['/fi/', 'fi'],
    ['/fi/casino', 'fi'],
    ['/fil', 'en'],
    ['/finnish', 'en'],
    ['/casino/fi', 'en'],
    ['/en', 'en'],
    ['', 'en'],
  ] as const)('reads %j as %s', (pathname, language) => {
    expect(languageOfPath(pathname)).toBe(language)
  })
})

describe('the path of a page in a language', () => {
  it('gives English no prefix and Finnish the prefix /fi', () => {
    expect(languagePrefix('en')).toBe('')
    expect(languagePrefix('fi')).toBe('/fi')
  })

  it.each([
    ['/', 'en', '/'],
    ['/', 'fi', '/fi'],
    ['/casino', 'en', '/casino'],
    ['/casino', 'fi', '/fi/casino'],
  ] as const)('puts %s in %s at %s', (pagePath, language, address) => {
    expect(pathForLanguage(pagePath, language)).toBe(address)
  })

  it.each([
    ['/', '/'],
    ['/casino', '/casino'],
    ['/fi', '/'],
    ['/fi/', '/'],
    ['/fi/casino', '/casino'],
    ['/fil', '/fil'],
  ])('removes the language of %s to give %s', (pathname, pagePath) => {
    expect(pathWithoutLanguage(pathname)).toBe(pagePath)
  })
})

describe('addressInLanguage', () => {
  it('keeps the whole query string and the fragment', () => {
    const address = {
      pathname: '/casino',
      search: '?category=slots&supplier=a&supplier=b&sort=new&shown=60',
      hash: '#results',
    }
    expect(addressInLanguage(address, 'fi')).toBe(
      '/fi/casino?category=slots&supplier=a&supplier=b&sort=new&shown=60#results',
    )
  })

  it('goes back from Finnish to English on the same page', () => {
    expect(addressInLanguage({ pathname: '/fi/casino', search: '?q=x', hash: '' }, 'en')).toBe(
      '/casino?q=x',
    )
    expect(addressInLanguage({ pathname: '/fi', search: '', hash: '#top' }, 'en')).toBe('/#top')
  })

  it('gives the same address for the current language', () => {
    expect(addressInLanguage({ pathname: '/fi', search: '?a=1', hash: '' }, 'fi')).toBe('/fi?a=1')
    expect(addressInLanguage({ pathname: '/', search: '', hash: '' }, 'en')).toBe('/')
  })
})

/**
 * A browser reads an address that starts with `//` or `/\` as an address on
 * another site, so no result of these helpers may start that way.
 */
describe('an address with repeated slashes or a backslash at its start', () => {
  const cases = [
    ['//example.org', 'en', '/example.org'],
    ['//example.org', 'fi', '/fi/example.org'],
    ['/fi//example.org', 'en', '/example.org'],
    ['/fi//example.org', 'fi', '/fi/example.org'],
    ['/fi/\\example.org', 'en', '/example.org'],
    ['/\\example.org', 'en', '/example.org'],
    ['/fi//2130706433', 'en', '/2130706433'],
    ['/fi///\\2130706433', 'en', '/2130706433'],
  ] as const

  it.each(cases)('changes %s in %s to %s', (pathname, language, expected) => {
    const address = addressInLanguage({ pathname, search: '?a=1', hash: '#b' }, language)

    expect(address).toBe(`${expected}?a=1#b`)
    expect(staysOnOrigin(address, 'https://igames.test')).toBe(true)
  })

  it('keeps exactly one slash at the start of a path without a language', () => {
    expect(pathWithoutLanguage('//example.org')).toBe('/example.org')
    expect(pathWithoutLanguage('/fi//example.org')).toBe('/example.org')
    expect(pathWithoutLanguage('/fi')).toBe('/')
    expect(pathWithoutLanguage('')).toBe('/')
  })
})

describe('staysOnOrigin', () => {
  const origin = 'https://igames.test'

  it.each(['/casino', '/fi/casino?a=1#b', '/'])('accepts the address %s on the site', (address) => {
    expect(staysOnOrigin(address, origin)).toBe(true)
  })

  it.each([
    '//example.org',
    '/\\example.org',
    '//2130706433',
    'https://example.org/',
    'javascript:alert(1)',
  ])('refuses the address %s', (address) => {
    expect(staysOnOrigin(address, origin)).toBe(false)
  })
})
