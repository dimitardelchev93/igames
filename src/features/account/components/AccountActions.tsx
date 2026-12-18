'use client'

import type { Route } from 'next'
import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { gamesPagePath } from '@/config/routes'
import { localizedRoute } from '@/i18n/languageAddress'

import { useAccount } from '../hooks/useAccount'
import styles from './AccountActions.module.scss'

/** The fragment of the Games page address that opens the favourites view. */
export const favouritesFragment = 'favourites'

/**
 * The account actions of the header panel: "Log in" and "Create account"
 * for a guest, "Favourites" and "Log out" for an account, and nothing while
 * accounts are off or the state is not known. During an outage the panel
 * says so and offers Retry; after a sign-out that the server did not
 * confirm, it offers to log out again. A page with no catalogue leads
 * Favourites to the Games page, which opens the view.
 */
export function AccountActions() {
  const {
    text,
    language,
    session,
    signOutState,
    favouritesCatalogue,
    openDialog,
    signOut,
    retrySessionCheck,
  } = useAccount()
  const [retrying, setRetrying] = useState(false)

  if (session.status === 'unavailable') {
    return (
      <>
        <Notice tone="info" className={styles.notice}>
          {text.unavailable}
        </Notice>
        <Button variant="secondary" onClick={retrySessionCheck}>
          {text.retry}
        </Button>
      </>
    )
  }
  if (session.status === 'guest') {
    return (
      <>
        {signOutState === 'unconfirmed' || (retrying && signOutState === 'pending') ? (
          <>
            <Notice tone="error" className={styles.notice}>
              {text.signOutUnconfirmed}
            </Notice>
            <Button
              variant="secondary"
              pending={signOutState === 'pending'}
              onClick={() => {
                setRetrying(true)
                void signOut()
              }}
            >
              {text.retryLogOut}
            </Button>
          </>
        ) : null}
        <Button variant="primary" onClick={() => openDialog('log-in')}>
          {text.logIn}
        </Button>
        <Button variant="secondary" onClick={() => openDialog('create-account')}>
          {text.createAccount}
        </Button>
      </>
    )
  }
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
      <Button variant="secondary" onClick={() => void signOut()}>
        {text.logOut}
      </Button>
    </>
  )
}
