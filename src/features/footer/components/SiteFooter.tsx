import { getSectionContent } from '@/content/sectionContent'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

import { footerAddresses, languageOptions } from '../utils/footerNavigation'
import { FooterContent } from './FooterContent'
import { LanguageSwitch, type LanguageSwitchProps } from './LanguageSwitch'

export type SiteFooterProps = Readonly<{
  language: Language
  /** The English address of the page, such as `/casino`. */
  pagePath: string
  /** How the language switch loads the other language; see `LanguageSwitch`. */
  switchNavigation?: LanguageSwitchProps['navigation']
  /** The query string that the language links keep; see `LanguageSwitch`. */
  switchSearch?: LanguageSwitchProps['serverSearch']
}>

/**
 * The footer of a page in its language. It reads the dictionary and the
 * footer content on the server and passes the client switch only its own
 * strings.
 */
export async function SiteFooter({
  language,
  pagePath,
  switchNavigation,
  switchSearch,
}: SiteFooterProps) {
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
          options={languageOptions(language, (optionLanguage) =>
            localizedRoute(pagePath, optionLanguage),
          )}
          navigation={switchNavigation}
          serverSearch={switchSearch}
        />
      }
    />
  )
}
