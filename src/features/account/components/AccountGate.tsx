'use client'

import { useEffect, useRef } from 'react'

import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'

import { useAccount } from '../hooks/useAccount'
import styles from './AccountGate.module.scss'

/**
 * The account gate of a simple page that needs an account (Deposit, Banking
 * and Profile). It is a display rule in the browser, not a protection: the
 * page holds no private data. With accounts on, a guest sees one notice and
 * one Log in button below the heading, and the sign-in dialog opens one time
 * on the visit; after it closes, focus is on that button. A signed-in
 * visitor, and every visitor while accounts are off, sees the page as it is.
 */
export function AccountGate() {
  const { text, session, dialogView, openDialog } = useAccount()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const openedRef = useRef(false)
  const isGuest = session.status === 'guest'

  useEffect(() => {
    if (!isGuest || openedRef.current || dialogView !== null) {
      return
    }
    openedRef.current = true
    buttonRef.current?.focus()
    openDialog('log-in')
  }, [isGuest, dialogView, openDialog])

  if (!isGuest) {
    return null
  }
  return (
    <div className={styles.gate}>
      <Notice tone="info">{text.gateNotice}</Notice>
      <Button ref={buttonRef} variant="primary" onClick={() => openDialog('log-in')}>
        {text.logIn}
      </Button>
    </div>
  )
}
