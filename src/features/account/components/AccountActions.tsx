'use client'

import type { Route } from 'next'

import { Button } from '@/components/ui/Button'
import { gamesPagePath } from '@/config/routes'
import { localizedRoute } from '@/i18n/languageAddress'

import { useAccount } from '../hooks/useAccount'
import styles from './AccountActions.module.scss'

/** The fragment of the Games page address that opens the favourites view. */
export const favouritesFragment = 'favourites'

/**
 * The actions of a signed-in account in the account panel and the phone
 * "My account" view: Favourites, and Log out as a full-width button of its
 * own. A page with no catalogue leads Favourites to the Games page, which
 * opens the view. Each other state gets nothing here: a visitor with no
 * account finds Log in and Create account in the header row and the menu.
 */
export function AccountActions() {
  const { text, language, session, favouritesCatalogue, openDialog, signOut } = useAccount()

  if (session.status !== 'account') {
    return null
  }
  return (
    <>
      {favouritesCatalogue ? (
        <Button variant="secondary" onClick={() => openDialog('favourites')}>
          {text.favourites}
        </Button>
      ) : (
        <Button
          variant="secondary"
          href={`${localizedRoute(gamesPagePath, language)}#${favouritesFragment}` as Route}
        >
          {text.favourites}
        </Button>
      )}
      <Button variant="primary" onClick={() => void signOut()} className={styles.logOut}>
        {text.logOut}
      </Button>
    </>
  )
}
