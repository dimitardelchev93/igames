import type { ReactNode } from 'react'

import { gamesPagePath } from '@/config/routes'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { guestAccountDisplay, type AccountDisplay } from '../accountDisplay'
import { headerAddresses } from '../headerNavigation'
import { LevelProgressStrip } from './LevelProgressStrip'
import { SiteNavigation } from './SiteNavigation'

type GamesPageHeaderProps = Readonly<{
  language: Language
  /** What the header shows for the visitor. Default: the guest preview. */
  account?: AccountDisplay
  /** The slot for the sign-in actions of the account panel. */
  accountActions?: ReactNode
}>

/**
 * The header of the Games page: the shared navigation row and, below it,
 * the level strip, which only this page shows. Both read the same account
 * values.
 */
export function GamesPageHeader({
  language,
  account = guestAccountDisplay,
  accountActions,
}: GamesPageHeaderProps) {
  return (
    <>
      <SiteNavigation
        language={language}
        pagePath={gamesPagePath}
        account={account}
        accountActions={accountActions}
      />
      <LevelProgressStrip
        account={account}
        text={getDictionary(language).header}
        rewardsHref={headerAddresses(language).rewards}
      />
    </>
  )
}
