/**
 * @jest-environment node
 */
import {
  getRedirectUrl,
  getRewrittenUrl,
  isRewrite,
  unstable_doesMiddlewareMatch,
} from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'

import { config } from '@/proxy'

import { gamesStateRoutePath, gamesStateVisitRedirectPath, routeLanguage } from '../languageProxy'

const origin = 'https://igames.test'

type RequestOptions = Readonly<{
  headers?: Record<string, string>
  cookie?: string
}>

function requestFor(path: string, { headers = {}, cookie }: RequestOptions = {}) {
  return new NextRequest(`${origin}${path}`, {
    headers: { ...headers, ...(cookie ? { cookie } : {}) },
  })
}

const siteLinkClick = { 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'same-origin' }
const typedAddress = { 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none' }

/**
 * The request headers that the proxy passes on, read from the response as the
 * framework reads them.
 */
function passedHeader(response: Response, name: string): string | null {
  return response.headers.get(`x-middleware-request-${name}`)
}

describe('language proxy', () => {
  it('serves an English address from the English segment and keeps the query', () => {
    const response = routeLanguage(requestFor('/casino?ref=news'))

    expect(isRewrite(response)).toBe(true)
    expect(getRewrittenUrl(response)).toBe(`${origin}/en/casino?ref=news`)
    expect(passedHeader(response, 'x-igames-language')).toBe('en')
  })

  it('serves / from /en with no redirect and no cookie when there is no cookie', () => {
    const response = routeLanguage(requestFor('/'))

    expect(getRewrittenUrl(response)).toBe(`${origin}/en`)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('lets a Finnish address through with its language', () => {
    const response = routeLanguage(requestFor('/fi/casino'))

    expect(isRewrite(response)).toBe(false)
    expect(getRedirectUrl(response)).toBeNull()
    expect(passedHeader(response, 'x-igames-language')).toBe('fi')
  })

  it.each([
    ['/en', '/'],
    ['/en/casino?sort=new', '/casino?sort=new'],
    ['/en/fi', '/fi'],
  ])('redirects %s permanently to %s', (path, target) => {
    const response = routeLanguage(requestFor(path))

    expect(response.status).toBe(308)
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`)
  })

  it('does not treat a marker from outside as its own', () => {
    const response = routeLanguage(
      requestFor('/en/casino', { headers: { 'x-igames-language-rewrite': 'guess' } }),
    )

    expect(response.status).toBe(308)
  })

  it('replaces a language header from outside with the language of the address', () => {
    const response = routeLanguage(
      requestFor('/missing-page', { headers: { 'x-igames-language': 'fi' } }),
    )

    expect(passedHeader(response, 'x-igames-language')).toBe('en')
  })

  it('removes both proxy headers from a gallery request and changes nothing else', () => {
    const response = routeLanguage(
      requestFor('/gallery', {
        headers: { 'x-igames-language': 'fi', 'x-igames-language-rewrite': 'guess' },
      }),
    )

    expect(isRewrite(response)).toBe(false)
    expect(getRedirectUrl(response)).toBeNull()
    expect(passedHeader(response, 'x-igames-language')).toBeNull()
    expect(passedHeader(response, 'x-igames-language-rewrite')).toBeNull()
    expect(response.headers.get('x-middleware-override-headers')).not.toContain('x-igames')
  })

  describe('the remembered language', () => {
    it('sends a typed visit to / with the Finnish choice to /fi, without caching', () => {
      const response = routeLanguage(
        requestFor('/?q=1', { headers: typedAddress, cookie: 'igames-language=fi' }),
      )

      expect(response.status).toBe(307)
      expect(getRedirectUrl(response)).toBe(`${origin}/fi?q=1`)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    })

    it('keeps a click on an English link of the site on the English page', () => {
      const response = routeLanguage(
        requestFor('/', { headers: siteLinkClick, cookie: 'igames-language=fi' }),
      )

      expect(getRewrittenUrl(response)).toBe(`${origin}/en`)
      const cookie = response.headers.get('set-cookie') ?? ''
      expect(cookie).toMatch(/^igames-language=en;/)
      for (const attribute of ['Path=/', 'Max-Age=31536000', 'SameSite=lax', 'Secure']) {
        expect(cookie).toContain(attribute)
      }
    })

    it('writes the Finnish choice on a click on a Finnish link, without HttpOnly', () => {
      const response = routeLanguage(requestFor('/fi/faq', { headers: siteLinkClick }))
      const cookie = response.headers.get('set-cookie') ?? ''

      expect(cookie).toMatch(/^igames-language=fi;/)
      expect(cookie).not.toMatch(/HttpOnly/i)
    })

    it.each([
      ['a typed English address', '/casino', typedAddress],
      ['a fetch of the router', '/casino', { 'sec-fetch-mode': 'cors' }],
      ['a request without fetch metadata', '/casino', {}],
    ])('does not change the choice for %s', (_name, path, headers) => {
      const response = routeLanguage(requestFor(path, { headers, cookie: 'igames-language=fi' }))

      expect(response.headers.get('set-cookie')).toBeNull()
    })

    it('ignores a cookie value that is not a language', () => {
      const response = routeLanguage(
        requestFor('/', { headers: typedAddress, cookie: 'igames-language=de' }),
      )

      expect(getRewrittenUrl(response)).toBe(`${origin}/en`)
    })
  })
})

describe('the Games state route', () => {
  it.each([
    ['/casino?category=jackpots', '/en/casino/state?category=jackpots', 'en'],
    [
      '/casino?suppliers=netent,quickspin&ref=news',
      '/en/casino/state?suppliers=netent,quickspin&ref=news',
      'en',
    ],
    ['/casino?sort=', '/en/casino/state?sort=', 'en'],
    ['/fi/casino?shown=40', '/fi/casino/state?shown=40', 'fi'],
    ['/fi/casino?game=sweet-bonanza', '/fi/casino/state?game=sweet-bonanza', 'fi'],
  ])('serves %s from the state route', (path, target, language) => {
    const response = routeLanguage(requestFor(path))

    expect(isRewrite(response)).toBe(true)
    expect(getRewrittenUrl(response)).toBe(`${origin}${target}`)
    expect(passedHeader(response, 'x-igames-language')).toBe(language)
  })

  it.each([
    ['/casino', `${origin}/en/casino`],
    ['/casino?ref=news', `${origin}/en/casino?ref=news`],
  ])('keeps the prerendered page for %s', (path, target) => {
    expect(getRewrittenUrl(routeLanguage(requestFor(path)))).toBe(target)
  })

  it('lets the Finnish Games page with no catalogue parameter through', () => {
    const response = routeLanguage(requestFor('/fi/casino?ref=news'))

    expect(isRewrite(response)).toBe(false)
    expect(getRedirectUrl(response)).toBeNull()
  })

  it.each([['/sports?category=jackpots'], ['/?sort=a-z'], ['/fi/faq?game=sweet-bonanza']])(
    'leaves %s off the state route',
    (path) => {
      expect(getRewrittenUrl(routeLanguage(requestFor(path))) ?? '').not.toContain('/casino/state')
    },
  )

  it('remembers the Finnish choice on a click on a Finnish link with filters', () => {
    const response = routeLanguage(
      requestFor('/fi/casino?category=jackpots', { headers: siteLinkClick }),
    )

    expect(getRewrittenUrl(response)).toBe(`${origin}/fi/casino/state?category=jackpots`)
    expect(response.headers.get('set-cookie') ?? '').toMatch(/^igames-language=fi;/)
  })

  it.each([
    ['/casino/state', '/casino'],
    ['/casino/state?category=jackpots', '/casino?category=jackpots'],
    ['/en/casino/state', '/casino'],
    ['/en/casino/state?sort=a-z', '/casino?sort=a-z'],
    ['/fi/casino/state', '/fi/casino'],
    ['/fi/casino/state?shown=40', '/fi/casino?shown=40'],
  ])('sends a direct visit to %s to %s in one step', (path, target) => {
    const response = routeLanguage(requestFor(path))

    expect(response.status).toBe(308)
    expect(getRedirectUrl(response)).toBe(`${origin}${target}`)
  })

  it('keeps the redirect on the origin of the request whatever the query holds', () => {
    const response = routeLanguage(
      requestFor('/casino/state?game=//example.org&category=https://example.org'),
    )

    expect(new URL(getRedirectUrl(response) ?? '').origin).toBe(origin)
  })

  it('does not accept a marker from outside for the state route', () => {
    const response = routeLanguage(
      requestFor('/fi/casino/state', { headers: { 'x-igames-language-rewrite': 'guess' } }),
    )

    expect(response.status).toBe(308)
  })

  describe('gamesStateRoutePath', () => {
    it.each([
      ['/casino', 'category=all', '/en/casino/state'],
      ['/fi/casino', 'suppliers=', '/fi/casino/state'],
      ['/casino', 'ref=news', undefined],
      ['/casino/state', 'sort=a-z', undefined],
      ['/casinos', 'sort=a-z', undefined],
      ['/fi', 'sort=a-z', undefined],
    ])('gives %s?%s the path %s', (pathname, query, expected) => {
      expect(gamesStateRoutePath(pathname, new URLSearchParams(query))).toBe(expected)
    })
  })

  describe('gamesStateVisitRedirectPath', () => {
    it.each([
      ['/casino/state', '/casino'],
      ['/en/casino/state', '/casino'],
      ['/fi/casino/state', '/fi/casino'],
      ['/casino', undefined],
      ['/casino/state/more', undefined],
      ['/fi/casino', undefined],
    ])('gives %s the target %s', (pathname, expected) => {
      expect(gamesStateVisitRedirectPath(pathname)).toBe(expected)
    })
  })
})

describe('proxy matcher', () => {
  it.each([
    '/',
    '/casino',
    '/fi',
    '/fi/faq',
    '/en/casino',
    '/gallery',
    '/a/b/c',
    '/fi/example.org',
  ])('runs for the page address %s', (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true)
  })

  it.each([
    '/api/health',
    '/_next/static/chunks/main.js',
    '/favicon.ico',
    '/icon.svg',
    '/apple-icon.png',
  ])('leaves out %s', (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false)
  })
})
