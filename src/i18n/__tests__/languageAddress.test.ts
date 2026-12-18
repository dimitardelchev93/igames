/** @jest-environment node */
import {
  addressInLanguage,
  languageOfPath,
  languagePrefix,
  pathForLanguage,
  pathWithoutLanguage,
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
