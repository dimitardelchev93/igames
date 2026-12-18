'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, type MouseEvent } from 'react'

import { routeInLanguage, staysOnOrigin } from '@/i18n/languageAddress'
import { serializeLanguageCookie } from '@/i18n/languageCookie'
import type { Language } from '@/i18n/languages'

import { LanguageChoice, type LanguageOption } from './LanguageChoice'

export type LanguageSwitchProps = Readonly<{
  heading: string
  /** The two options, each with the address of this page in its language. */
  options: readonly LanguageOption[]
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
 * The working language switch. Each link is a normal link to the same page in
 * its language, so it works without JavaScript. With JavaScript a click
 * remembers the choice in the language cookie and goes to the same page in
 * the other language with the whole query string and hash of the current
 * address, without a scroll, and the focus stays on the switch. An address
 * that would leave the site is never passed on: the click then follows the
 * link itself.
 */
export function LanguageSwitch({ heading, options, navigation = 'router' }: LanguageSwitchProps) {
  const router = useRouter()
  const regionRef = useRef<HTMLElement>(null)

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
    <LanguageChoice ref={regionRef} heading={heading} options={options} onChoose={chooseLanguage} />
  )
}
