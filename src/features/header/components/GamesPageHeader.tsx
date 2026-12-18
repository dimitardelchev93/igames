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
  /** What the header shows for the visitor. Default: a visitor with no account. */
  account?: AccountDisplay
  /** The slot for the actions of a signed-in account in its panel. */
  accountActions?: ReactNode
  /** The slot for Log in and Create account, in the row and the phone menu. */
  signInActions?: ReactNode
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
  signInActions,
}: GamesPageHeaderProps) {
  return (
    <>
      <SiteNavigation
        language={language}
        pagePath={gamesPagePath}
        account={account}
        accountActions={accountActions}
        signInActions={signInActions}
      />
      <LevelProgressStrip
        account={account}
        text={getDictionary(language).header}
        rewardsHref={headerAddresses(language).rewards}
      />
    </>
  )
}
