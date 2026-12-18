'use client'

import { createContext, useContext } from 'react'

import type { Language } from '@/i18n/languages'

import type { AccountApiError, AccountApiResult } from '../api/accountClient'
import type {
  AccountItem,
  AccountResponse,
  AccountSummary,
  CredentialsRequest,
} from '../api/contract'
import type { AccountText } from '../credentialsRules'

/**
 * The account state of the page:
 * - unknown: the first session check has not answered yet; the page shows
 *   the guest preview with no account action.
 * - checking: the first check of a visitor with the session hint runs.
 * - off: the server answered that accounts are off; no account control shows.
 * - unavailable: the session check failed, ran past its time limit or got a
 *   server fault. It is an outage, not "accounts off": the page shows the
 *   guest preview, the account panel offers Retry, and focus and a return of
 *   the network check again.
 * - guest: accounts are on and nobody is signed in.
 * - account: a signed-in account.
 */
export type AccountSessionState =
  | Readonly<{ status: 'unknown' | 'checking' | 'off' | 'unavailable' | 'guest' }>
  | Readonly<{ status: 'account'; account: AccountSummary }>

/**
 * The state of one private read: idle before the account is known, loading,
 * ready, or failed after a fault or its time limit; failed offers Retry.
 */
export type PrivateReadStatus = 'idle' | 'loading' | 'ready' | 'failed'

export type FavouritesState = Readonly<{
  status: PrivateReadStatus
  gameIds: readonly string[]
}>

export type AccountItems = Readonly<{
  rewards: readonly AccountItem[]
  notifications: readonly AccountItem[]
}>

export type AccountItemListName = keyof AccountItems

export type AccountItemsStatus = Readonly<Record<AccountItemListName, PrivateReadStatus>>

/**
 * The last sign-out of this page:
 * - idle: none, or a sign-in came after it.
 * - pending: the guest shows and the page waits for the server.
 * - confirmed: the server ended the session, or a session check found none.
 * - unconfirmed: the answer was lost and the session check did not find the
 *   session ended. The private data stays hidden and the page offers Retry.
 */
export type SignOutState = 'idle' | 'pending' | 'confirmed' | 'unconfirmed'

/** The views of the account dialog. */
export type AccountDialogView =
  'log-in' | 'create-account' | 'created' | 'favourites' | 'sign-out-unconfirmed'

/**
 * The result of a change of the favourites. `stale` means that the session
 * changed while the request ran (a sign-out, an expiry or another account):
 * the answer changed nothing, and the caller shows nothing for it.
 */
export type FavouriteChangeResult =
  | Readonly<{ kind: 'done' }>
  | Readonly<{ kind: 'stale' }>
  | Readonly<{ kind: 'failed'; error: AccountApiError }>

/** What the favourites view shows for one game. */
export type FavouriteGame = Readonly<{
  id: string
  name: string
  supplierName: string
  picture: Readonly<{
    src: string
    srcSet: string
    sizes: string
    width: number
    height: number
  }> | null
}>

/**
 * The games of the page that holds the catalogue, for the favourites view.
 * Without it, the Favourites action leads to the Games page.
 */
export type FavouritesCatalogue = Readonly<{
  describeGame: (gameId: string) => FavouriteGame | null
  openGame: (gameId: string) => void
}>

export type AccountContextValue = Readonly<{
  language: Language
  text: AccountText
  session: AccountSessionState
  favourites: FavouritesState
  items: AccountItems
  itemsStatus: AccountItemsStatus
  signOutState: SignOutState
  /**
   * Signs in or registers. `isWanted` tells, when the answer arrives,
   * whether the visitor still waits for it; an answer that is not wanted, or
   * that arrives after another session change, shows no account by itself:
   * a session check decides.
   */
  signIn: (
    credentials: CredentialsRequest,
    isWanted?: () => boolean,
  ) => Promise<AccountApiResult<AccountResponse>>
  register: (
    credentials: CredentialsRequest,
    isWanted?: () => boolean,
  ) => Promise<AccountApiResult<AccountResponse>>
  signOut: () => Promise<void>
  saveFavourite: (gameId: string) => Promise<FavouriteChangeResult>
  removeFavourite: (gameId: string) => Promise<FavouriteChangeResult>
  markListRead: (list: AccountItemListName) => void
  /** Runs the session check again, for the Retry of an outage. */
  retrySessionCheck: () => void
  retryFavourites: () => void
  retryItems: (list: AccountItemListName) => void
  dialogView: AccountDialogView | null
  /** Opens the account dialog, or changes its view when it is open. */
  openDialog: (view: AccountDialogView) => void
  closeDialog: () => void
  /** The element that had focus when the closed dialog was asked to open. */
  readDialogOpener: () => Element | null
  favouritesCatalogue: FavouritesCatalogue | null
  setFavouritesCatalogue: (catalogue: FavouritesCatalogue | null) => void
}>

export const AccountContext = createContext<AccountContextValue | null>(null)

/**
 * The account state and actions of the page. Each page of the site has the
 * provider in its layout, so the header of each page reads it.
 */
export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext)
  if (!value) throw new Error('useAccount needs an AccountProvider above it.')
  return value
}

/** True when accounts are on and the page can offer the account actions. */
export function hasAccountActions(session: AccountSessionState): boolean {
  return session.status === 'guest' || session.status === 'account'
}
