import { NextResponse, type NextRequest } from 'next/server'

import { galleryPath } from '@/config/routes'

import { languageOfPath, pathForLanguage } from './languageAddress'
import { languageCookieAttributes, languageCookieName, readLanguageCookie } from './languageCookie'
import { languageRequestHeader } from './languageRequestHeader'
import { defaultLanguage, type Language } from './languages'

/**
 * The header that marks a request that this proxy rewrote to the English
 * route segment. The pages live under `/en` and `/fi`, and the public English
 * addresses have no prefix, so the proxy rewrites `/casino` to `/en/casino`
 * and sends a public `/en/...` address back to its address without the
 * prefix. In this application the rewritten request can reach the proxy a
 * second time; without the marker the second pass would answer the
 * rewritten `/en/...` path with that redirect. The value is new in each
 * server process, so a request from outside cannot carry it.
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
 * The language rules of each page request:
 * - `/en` and `/en/...` redirect permanently to the address without `/en`.
 * - An entry visit to `/` with the Finnish choice in the cookie goes to `/fi`.
 * - A Finnish address goes through with the language in a request header.
 * - Any other address is English: it is served from the `/en` segment.
 * - The gallery, a route of the gallery build only, goes through unchanged.
 * The query string stays in each redirect and rewrite.
 */
export function routeLanguage(request: NextRequest): NextResponse {
  if (request.headers.get(rewriteMarkerHeader) === rewriteMarker) return NextResponse.next()

  const { pathname } = request.nextUrl
  const headers = headersWithoutProxyValues(request)

  if (isGalleryPath(pathname)) return NextResponse.next({ request: { headers } })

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

  if (language !== defaultLanguage) {
    return rememberLanguage(request, NextResponse.next({ request: { headers } }), language)
  }

  const target = request.nextUrl.clone()
  target.pathname = pathname === '/' ? englishSegment : `${englishSegment}${pathname}`
  headers.set(rewriteMarkerHeader, rewriteMarker)
  return rememberLanguage(
    request,
    NextResponse.rewrite(target, { request: { headers } }),
    defaultLanguage,
  )
}
