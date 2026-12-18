'use client'

import type { ReactNode } from 'react'

import type { AccountDisplay } from '../accountDisplay'
import { AccountDisplayContext, type AccountItemList } from '../hooks/useAccountDisplay'

type AccountDisplayProviderProps = Readonly<{
  display: AccountDisplay
  onListOpened?: (list: AccountItemList) => void
  onListRetry?: (list: AccountItemList) => void
  accountDialogOpen?: boolean
  children: ReactNode
}>

/**
 * Gives the header the account state of the page. The header reads it in its
 * client parts, so the values change with no new server render.
 */
export function AccountDisplayProvider({
  display,
  onListOpened,
  onListRetry,
  accountDialogOpen = false,
  children,
}: AccountDisplayProviderProps) {
  return (
    <AccountDisplayContext value={{ display, onListOpened, onListRetry, accountDialogOpen }}>
      {children}
    </AccountDisplayContext>
  )
}
