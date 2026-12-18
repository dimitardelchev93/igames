import type { Route } from 'next'

import { gamesPagePath, simplePages } from '@/config/routes'
import type { FooterLinkKey } from '@/content/entries/footer'
import { localizedRoute } from '@/i18n/languageAddress'
import { languageNames, languages, type Language } from '@/i18n/languages'

import type { LanguageOption } from '../components/LanguageChoice'

/**
 * The English path of the page behind each footer link. The footer content
 * gives the groups and the order of the links; this table gives their pages.
 */
const footerLinkPaths: Readonly<Record<FooterLinkKey, string>> = {
  rewards: simplePages.rewards.path,
  games: gamesPagePath,
  banking: simplePages.banking.path,
  profile: simplePages.profile.path,
  faq: simplePages.faq.path,
  responsibleGaming: simplePages.responsibleGaming.path,
  terms: simplePages.terms.path,
  customerSupport: simplePages.customerSupport.path,
}

/**
 * The address of each footer link in a language.
 */
export function footerAddresses(language: Language): Readonly<Record<FooterLinkKey, Route>> {
  const entries = Object.entries(footerLinkPaths).map(([key, path]) => [
    key,
    localizedRoute(path, language),
  ])
  return Object.fromEntries(entries) as Record<FooterLinkKey, Route>
}

/**
 * The language options in the order of the reference, Suomi then English,
 * each with the address that `addressOf` gives for its language.
 */
export function languageOptions(
  current: Language,
  addressOf: (language: Language) => Route,
): LanguageOption[] {
  return [...languages].reverse().map((language) => ({
    language,
    name: languageNames[language],
    href: addressOf(language),
    current: language === current,
  }))
}
