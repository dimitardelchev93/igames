import { NextResponse, type NextRequest } from 'next/server'

import { hasCatalogueParameter } from '@/config/catalogueAddress'
import { galleryPath, gamesPagePath, gamesStatePath } from '@/config/routes'

import { languageOfPath, pathForLanguage, pathWithoutLanguage } from './languageAddress'
import { languageCookieAttributes, languageCookieName, readLanguageCookie } from './languageCookie'
import { languageRequestHeader } from './languageRequestHeader'
import { defaultLanguage, type Language } from './languages'

/**
 * The header that marks a request that this proxy rewrote to a route
 * segment: the English segment, or the Games state route. The pages live
 * under `/en` and `/fi`, and the public English addresses have no prefix,
 * so the proxy rewrites `/casino` to `/en/casino` and sends a public
 * `/en/...` address back to its address without the prefix. In this
 * application the rewritten request can reach the proxy a second time;
 * without the marker the second pass would answer the rewritten `/en/...`
 * path with that redirect. The value is new in each server process, so a
 * request from outside cannot carry it.
 */
const rewriteMarkerHeader = 'x-igames-language-rewrite'
const rewriteMarker = crypto.randomUUID()

const englishSegment = `/${defaultLanguage}`

function isGalleryPath(pathname: string): boolean {
  return pathname === galleryPath || pathname.startsWith(`${galleryPath}/`)
}

/**
 * The request headers without a client copy of the two headers that only
 * this proxy may set.
 */
function headersWithoutProxyValues(request: NextRequest): Headers {
  const headers = new Headers(request.headers)
  headers.delete(rewriteMarkerHeader)
  headers.delete(languageRequestHeader)
  return headers
}

function isEnglishSegmentPath(pathname: string): boolean {
  return pathname === englishSegment || pathname.startsWith(`${englishSegment}/`)
}

/**
 * A click on a link of the site that loads a new document: the language
 * switch without JavaScript. A fetch of the router, a prefetch, a typed
 * address and a request without fetch metadata do not count.
 */
function isSiteLinkNavigation(request: NextRequest): boolean {
  return (
    request.headers.get('sec-fetch-mode') === 'navigate' &&
    request.headers.get('sec-fetch-site') === 'same-origin'
  )
}

/**
 * A visit that the visitor started: a typed address, a bookmark or a new
 * tab, as against a click on a link of the site.
 */
function isEntryVisit(request: NextRequest): boolean {
  return (
    request.headers.get('sec-fetch-mode') === 'navigate' &&
    request.headers.get('sec-fetch-site') === 'none'
  )
}

function isSecureRequest(request: NextRequest): boolean {
  return (
    request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https'
  )
}

/**
 * Writes the language cookie on a click on a link of the site when the
 * remembered language is not the language of the address. The language switch
 * writes it in the browser at the click; this covers a click without
 * JavaScript. A typed address does not change the remembered choice.
 */
function rememberLanguage(request: NextRequest, response: NextResponse, language: Language) {
  if (!isSiteLinkNavigation(request)) return response
  const remembered = readLanguageCookie(request.cookies.get(languageCookieName)?.value)
  if (remembered === language || (remembered === undefined && language === defaultLanguage)) {
    return response
  }
  response.cookies.set(
    languageCookieName,
    language,
    languageCookieAttributes(isSecureRequest(request)),
  )
  return response
}

function redirectTo(request: NextRequest, pathname: string, status: 307 | 308) {
  const target = request.nextUrl.clone()
  target.pathname = pathname
  return NextResponse.redirect(target, status)
}

/**
 * Serves the request from another route segment. The query stays, the
 * request carries the marker for the second pass, and the language choice is
 * remembered as for any page of that language.
 */
function rewriteTo(request: NextRequest, pathname: string, headers: Headers, language: Language) {
  const target = request.nextUrl.clone()
  target.pathname = pathname
  headers.set(rewriteMarkerHeader, rewriteMarker)
  return rememberLanguage(request, NextResponse.rewrite(target, { request: { headers } }), language)
}

/**
 * The language and the page path of an address. A path in the English
 * segment counts as English too, so `/casino/state`, `/en/casino/state` and
 * `/fi/casino/state` all name the same page.
 */
function readPageAddress(pathname: string): Readonly<{ language: Language; pagePath: string }> {
  if (isEnglishSegmentPath(pathname)) {
    return { language: defaultLanguage, pagePath: pathname.slice(englishSegment.length) || '/' }
  }
  return { language: languageOfPath(pathname), pagePath: pathWithoutLanguage(pathname) }
}

/**
 * The Games page address for a direct visit to the internal Games state
 * route, in the language of the visit; undefined for any other address. The
 * result is a path only, so a redirect to it stays on the origin of the
 * request.
 */
export function gamesStateVisitRedirectPath(pathname: string): string | undefined {
  const { language, pagePath } = readPageAddress(pathname)
  return pagePath === gamesStatePath ? pathForLanguage(gamesPagePath, language) : undefined
}

/**
 * The route segment that serves a Games page address with at least one
 * catalogue parameter: `/en/casino/state` or `/fi/casino/state`. Undefined
 * for any other address, which keeps its prerendered page.
 */
export function gamesStateRoutePath(
  pathname: string,
  query: Pick<URLSearchParams, 'has'>,
): string | undefined {
  const { language, pagePath } = readPageAddress(pathname)
  if (pagePath !== gamesPagePath || !hasCatalogueParameter(query)) return undefined
  return `/${language}${gamesStatePath}`
}

/**
 * The language rules of each page request:
 * - `/en` and `/en/...` redirect permanently to the address without `/en`.
 * - An entry visit to `/` with the Finnish choice in the cookie goes to `/fi`.
 * - A Finnish address goes through with the language in a request header.
 * - Any other address is English: it is served from the `/en` segment.
 * - The gallery, a route of the gallery build only, goes through unchanged.
 * - A direct visit to the Games state route, in any language, redirects
 *   permanently to the Games page of that language.
 * - A Games page address with a catalogue parameter is served from the Games
 *   state route of its language, which renders that state on the server.
 *   The Games page with no catalogue parameter stays prerendered.
 * The query string stays in each redirect and rewrite.
 */
export function routeLanguage(request: NextRequest): NextResponse {
  if (request.headers.get(rewriteMarkerHeader) === rewriteMarker) return NextResponse.next()

  const { pathname } = request.nextUrl
  const headers = headersWithoutProxyValues(request)

  if (isGalleryPath(pathname)) return NextResponse.next({ request: { headers } })

  const gamesPageTarget = gamesStateVisitRedirectPath(pathname)
  if (gamesPageTarget) return redirectTo(request, gamesPageTarget, 308)

  if (isEnglishSegmentPath(pathname)) {
    return redirectTo(request, pathname.slice(englishSegment.length) || '/', 308)
  }

  const language = languageOfPath(pathname)
  const remembered = readLanguageCookie(request.cookies.get(languageCookieName)?.value)

  if (pathname === '/' && remembered && remembered !== defaultLanguage && isEntryVisit(request)) {
    const response = redirectTo(request, pathForLanguage('/', remembered), 307)
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  }

  headers.set(languageRequestHeader, language)

  const stateRoutePath = gamesStateRoutePath(pathname, request.nextUrl.searchParams)
  if (stateRoutePath) return rewriteTo(request, stateRoutePath, headers, language)

  if (language !== defaultLanguage) {
    return rememberLanguage(request, NextResponse.next({ request: { headers } }), language)
  }

  const englishPath = pathname === '/' ? englishSegment : `${englishSegment}${pathname}`
  return rewriteTo(request, englishPath, headers, defaultLanguage)
}
