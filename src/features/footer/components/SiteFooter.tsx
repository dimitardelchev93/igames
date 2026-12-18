import type { Route } from 'next'

import { gamesPagePath, simplePages } from '@/config/routes'
import type { FooterLinkKey } from '@/content/entries/footer'
import { getSectionContent } from '@/content/getSectionContent'
import { getDictionary } from '@/i18n/getDictionary'
import { localizedRoute } from '@/i18n/languageAddress'
import { languageNames, languages, type Language } from '@/i18n/languages'

import { FooterContent } from './FooterContent'
import type { LanguageOption } from './LanguageChoice'
import { LanguageSwitch, type LanguageSwitchProps } from './LanguageSwitch'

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

function footerAddresses(language: Language): Readonly<Record<FooterLinkKey, Route>> {
  const entries = Object.entries(footerLinkPaths).map(([key, path]) => [
    key,
    localizedRoute(path, language),
  ])
  return Object.fromEntries(entries) as Record<FooterLinkKey, Route>
}

/**
 * The language options of a page in the order of the reference, Suomi then
 * English, each with the address of the same page in its language.
 */
function languageOptions(pagePath: string, current: Language): LanguageOption[] {
  return [...languages].reverse().map((language) => ({
    language,
    name: languageNames[language],
    href: localizedRoute(pagePath, language),
    current: language === current,
  }))
}

export type SiteFooterProps = Readonly<{
  language: Language
  /** The English address of the page, such as `/casino`. */
  pagePath: string
  /** How the language switch loads the other language; see `LanguageSwitch`. */
  switchNavigation?: LanguageSwitchProps['navigation']
}>

/**
 * The footer of a page in its language. It reads the dictionary and the
 * footer content on the server and passes the client switch only its own
 * strings.
 */
export async function SiteFooter({ language, pagePath, switchNavigation }: SiteFooterProps) {
  const text = getDictionary(language).footer
  const content = await getSectionContent('footer', language)

  return (
    <FooterContent
      content={content}
      text={text}
      addresses={footerAddresses(language)}
      languageChoice={
        <LanguageSwitch
          heading={text.languageHeading}
          options={languageOptions(pagePath, language)}
          navigation={switchNavigation}
        />
      }
    />
  )
}
