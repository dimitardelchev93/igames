'use client'

import { Button } from '@/components/ui/Button'

import { useAccount } from '../hooks/useAccount'
import styles from './SignInActions.module.scss'

/**
 * The account actions of a visitor with no account, for the header row and
 * the phone menu: "Log in" and "Create account". The server HTML holds them,
 * so a guest sees them at the first paint. During an outage they give way to
 * a short note and Retry. After a log out that the server did not confirm,
 * "Log out again" takes their place. While accounts are off they keep their
 * place but are hidden, inert and left out of the accessibility tree, so the
 * row does not move. During the session check and for a signed-in visitor
 * there is nothing here.
 */
export function SignInActions() {
  const { text, session, signOutState, openDialog, signOut, retrySessionCheck } = useAccount()

  if (session.status === 'account' || session.status === 'checking') {
    return null
  }
  if (session.status === 'unavailable') {
    return (
      <>
        <p className={styles.note} role="status">
          {text.unavailableShort}
        </p>
        <Button variant="secondary" onClick={retrySessionCheck} className={styles.action}>
          {text.retry}
        </Button>
      </>
    )
  }
  if (session.status === 'guest' && signOutState !== 'idle' && signOutState !== 'confirmed') {
    return (
      <Button
        variant="secondary"
        pending={signOutState === 'pending'}
        onClick={() => void signOut()}
        className={styles.action}
      >
        {text.retryLogOut}
      </Button>
    )
  }
  const actions = (
    <>
      <Button variant="primary" onClick={() => openDialog('log-in')} className={styles.action}>
        {text.logIn}
      </Button>
      <Button
        variant="secondary"
        onClick={() => openDialog('create-account')}
        className={styles.action}
        data-sign-in-action="create-account"
      >
        {text.createAccount}
      </Button>
    </>
  )
  if (session.status === 'off') {
    return (
      <span className={styles.spaceOnly} aria-hidden="true" inert>
        {actions}
      </span>
    )
  }
  return actions
}
