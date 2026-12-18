'use client'

import { type ReactNode, useMemo } from 'react'

import { AccountProvider } from '@/features/account/components/AccountProvider'
import type { AccountText } from '@/features/account/credentialsRules'
import {
  useAccount,
  type AccountItems,
  type AccountItemsStatus,
  type AccountSessionState,
} from '@/features/account/hooks/useAccount'
import {
  displaySignedInAccount,
  guestAccountDisplay,
  type AccountDisplay,
  type AccountListStatus,
} from '@/features/header/accountDisplay'
import { AccountDisplayProvider } from '@/features/header/components/AccountDisplayProvider'
import type { Language } from '@/i18n/languages'

type SiteAccountProviderProps = Readonly<{
  language: Language
  text: AccountText
  children: ReactNode
}>

function listStatus(status: AccountItemsStatus[keyof AccountItemsStatus]): AccountListStatus {
  return status === 'idle' ? 'loading' : status
}

/**
 * What the header shows for each account state. Until the state is known,
 * while accounts are off and during an outage, it is the guest preview of
 * the server HTML.
 */
function displayAccountState(
  session: AccountSessionState,
  items: AccountItems,
  itemsStatus: AccountItemsStatus,
): AccountDisplay {
  if (session.status === 'checking') {
    return { status: 'checking' }
  }
  if (session.status === 'account') {
    return displaySignedInAccount(
      session.account,
      items.rewards.map(({ id }) => id),
      items.notifications.map(({ id }) => id),
      {
        rewards: listStatus(itemsStatus.rewards),
        notifications: listStatus(itemsStatus.notifications),
      },
    )
  }
  return guestAccountDisplay
}

function HeaderAccountBridge({ children }: Readonly<{ children: ReactNode }>) {
  const { session, items, itemsStatus, markListRead, retryItems, dialogView } = useAccount()
  const display = useMemo(
    () => displayAccountState(session, items, itemsStatus),
    [session, items, itemsStatus],
  )
  return (
    <AccountDisplayProvider
      display={display}
      onListOpened={markListRead}
      onListRetry={retryItems}
      accountDialogOpen={dialogView !== null}
    >
      {children}
    </AccountDisplayProvider>
  )
}

/**
 * The account state of each page of a language: the header of each page
 * reads it, and the Games page adds the save control and the favourites.
 */
export function SiteAccountProvider({ language, text, children }: SiteAccountProviderProps) {
  return (
    <AccountProvider language={language} text={text}>
      <HeaderAccountBridge>{children}</HeaderAccountBridge>
    </AccountProvider>
  )
}
