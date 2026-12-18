import type { Route } from 'next'

import type { FooterLinkKey } from '@/content/entries/footer'
import { languageNames, languages, type Language } from '@/i18n/languages'

import type { LanguageOption } from '../components/LanguageChoice'

/**
 * Footer link addresses for the gallery and the tests: a fragment for each
 * link, so the examples need no route of the site.
 */
export const fixtureFooterAddresses: Readonly<Record<FooterLinkKey, Route>> = {
  rewards: '#rewards',
  games: '#games',
  banking: '#banking',
  profile: '#profile',
  faq: '#faq',
  responsibleGaming: '#responsible-gaming',
  terms: '#terms',
  customerSupport: '#customer-support',
}

/**
 * The two language options with one current language, in the order of the
 * reference: Suomi, then English.
 */
export function fixtureLanguageOptions(current: Language): LanguageOption[] {
  return [...languages].reverse().map((language) => ({
    language,
    name: languageNames[language],
    href: `#language-${language}`,
    current: language === current,
  }))
}
