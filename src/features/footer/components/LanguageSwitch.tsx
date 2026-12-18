'use client'

import { useRouter } from 'next/navigation'
import { Suspense, useEffect, useRef, type MouseEvent } from 'react'

import { routeInLanguage, staysOnOrigin } from '@/i18n/languageAddress'
import { serializeLanguageCookie } from '@/i18n/languageCookie'
import type { Language } from '@/i18n/languages'

import { useSearchAndFragment, useSearchChangeSignal } from '../hooks/useSearchAndFragment'
import { LanguageChoice, type LanguageOption } from './LanguageChoice'

export type LanguageSwitchProps = Readonly<{
  heading: string
  /** The two options, each with the address of this page in its language. */
  options: readonly LanguageOption[]
  /**
   * The query string of the address that the server rendered, with its `?`,
   * so the links of the server HTML already hold it. Empty by default.
   */
  serverSearch?: string
  /**
   * How a click loads the page in the other language: `router` keeps the
   * document, `document` loads a new one. The 404 page uses `document`: no
   * route matches its address, so the router has no page data to load.
   */
  navigation?: 'router' | 'document'
}>

/**
 * The language whose link had focus when the switch changed the language.
 * The page of the new language mounts a new switch, which takes the focus
 * back to that link.
 */
let languageToFocus: Language | undefined

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/**
 * The origin against which a link address is checked where the page origin
 * is not known, as on the server. A relative address that stays on this
 * origin stays on each origin; one that starts with `//` leaves it.
 */
const addressCheckOrigin = 'https://site.invalid'

/**
 * Each option with the query string and the fragment of the current
 * address, so a copied link, a new tab and a visit without the click
 * handler keep the state of the page. An address that would leave the site
 * keeps the plain address of the page.
 */
function withCurrentAddress(
  options: readonly LanguageOption[],
  searchAndFragment: string,
): LanguageOption[] {
  const hashStart = searchAndFragment.indexOf('#')
  const search = hashStart === -1 ? searchAndFragment : searchAndFragment.slice(0, hashStart)
  const hash = hashStart === -1 ? '' : searchAndFragment.slice(hashStart)
  return options.map((option) => {
    const href = routeInLanguage({ pathname: option.href, search, hash }, option.language)
    return staysOnOrigin(href, addressCheckOrigin) ? { ...option, href } : option
  })
}

/**
 * Renders nothing. It sits in a Suspense boundary of its own, so the links
 * keep their server HTML on a prerendered page, and tells them when the
 * router changes the query string.
 */
function SearchChangeSignal() {
  useSearchChangeSignal()
  return null
}

/**
 * The working language switch. Each link is a normal link to the same page in
 * its language, so it works without JavaScript. The server HTML holds the
 * address of the page with `serverSearch`, so a press before hydration keeps
 * the catalogue state. From hydration on, the `href` of each link holds the
 * query string and the fragment of the current address and follows each
 * change that the page makes in place, so a copied link and a new tab keep
 * the state of the page. Only the attribute changes: the links keep their
 * nodes and their size. With JavaScript a click remembers the choice in the
 * language cookie and goes to that address without a scroll, and the focus
 * stays on the switch. An address that would leave the site is never passed
 * on: the click then follows the link itself. With `document` navigation the
 * links keep the plain address of the page, as on the 404 page.
 */
export function LanguageSwitch({
  heading,
  options,
  navigation = 'router',
  serverSearch = '',
}: LanguageSwitchProps) {
  const router = useRouter()
  const regionRef = useRef<HTMLElement>(null)
  const searchAndFragment = useSearchAndFragment(serverSearch)
  const followsAddress = navigation === 'router'

  useEffect(() => {
    if (languageToFocus === undefined) return
    regionRef.current?.querySelector<HTMLElement>(`a[hreflang="${languageToFocus}"]`)?.focus()
    languageToFocus = undefined
  }, [])

  function chooseLanguage(language: Language, event: MouseEvent<HTMLAnchorElement>) {
    document.cookie = serializeLanguageCookie(language, window.location.protocol === 'https:')
    if (!isPlainLeftClick(event)) return
    const target = routeInLanguage(window.location, language)
    if (!staysOnOrigin(target, window.location.origin)) return
    event.preventDefault()
    const current = options.find((option) => option.current)
    if (current?.language === language) return
    if (navigation === 'document') {
      window.location.assign(target)
      return
    }
    languageToFocus = language
    router.push(target, { scroll: false })
  }

  return (
    <>
      <LanguageChoice
        ref={regionRef}
        heading={heading}
        options={followsAddress ? withCurrentAddress(options, searchAndFragment) : options}
        onChoose={chooseLanguage}
      />
      {followsAddress ? (
        <Suspense fallback={null}>
          <SearchChangeSignal />
        </Suspense>
      ) : null}
    </>
  )
}
