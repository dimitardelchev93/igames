import Link from 'next/link'

import { PageFrame } from '@/components/layout/PageFrame'
import { gamesPagePath, homePagePath } from '@/config/routes'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

type NotFoundPageProps = Readonly<{ language: Language }>

/**
 * The page of an address that does not exist: the frame, one level-one
 * heading, a link back to the Games page and the footer, in the language of
 * the address.
 */
export function NotFoundPage({ language }: NotFoundPageProps) {
  const { common } = getDictionary(language)
  return (
    <PageFrame
      header={<SiteNavigation language={language} pagePath={homePagePath} />}
      footer={
        <SiteFooter language={language} pagePath={homePagePath} switchNavigation="document" />
      }
    >
      <h1>{common.notFoundHeading}</h1>
      <p>
        <Link href={localizedRoute(gamesPagePath, language)}>{common.notFoundBackLink}</Link>
      </p>
    </PageFrame>
  )
}
