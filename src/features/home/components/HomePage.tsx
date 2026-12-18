import Link from 'next/link'
import type { ReactNode } from 'react'

import { SimplePage } from '@/components/layout/SimplePage'
import { gamesPagePath } from '@/config/routes'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { localizedRoute } from '@/i18n/languageAddress'
import type { Language } from '@/i18n/languages'

type HomePageProps = Readonly<{ language: Language; header?: ReactNode; footer?: ReactNode }>

/**
 * The home page. Its link to the Games page is in the server HTML, so a check
 * of the site address finds the words "Casino Games" on the English page.
 */
export function HomePage({ language, header, footer }: HomePageProps) {
  const { pageNames } = getDictionary(language).common
  return (
    <SimplePage name={pageNames.home} header={header} footer={footer}>
      <p>
        <Link href={localizedRoute(gamesPagePath, language)}>{pageNames.games}</Link>
      </p>
    </SimplePage>
  )
}
