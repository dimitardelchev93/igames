'use client'

import { createContext, useContext } from 'react'

import type { AccountDisplay } from '../accountDisplay'

/** The two item lists of the header: opening one marks its items as read. */
export type AccountItemList = 'rewards' | 'notifications'

export type AccountDisplayContextValue = Readonly<{
  display: AccountDisplay
  /** Called when the visitor opens a list, so its read marks can be stored. */
  onListOpened?: (list: AccountItemList) => void
  /** Called by the Retry of a list whose read failed. */
  onListRetry?: (list: AccountItemList) => void
  /**
   * True while a dialog of the account is open. The header then closes its
   * account panel and its phone menu, so one dialog is open at a time.
   */
  accountDialogOpen?: boolean
}>

export const AccountDisplayContext = createContext<AccountDisplayContextValue | null>(null)

/**
 * What the header shows for the visitor. A page that knows the account state
 * gives it through `AccountDisplayProvider`; without a provider, the header
 * shows the `account` prop of its server part, which is the guest preview by
 * default. The server HTML is the same in both cases.
 */
export function useAccountDisplay(fallback: AccountDisplay): AccountDisplayContextValue {
  return useContext(AccountDisplayContext) ?? { display: fallback }
}
