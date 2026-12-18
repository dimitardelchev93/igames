import type { AccountApiError, AccountApiResult } from '../api/accountClient'
import type { AccountErrorCode, AccountResponse, AccountSummary } from '../api/contract'
import type { AccountText } from '../credentialsRules'
import type { AccountContextValue, FavouriteGame } from '../hooks/useAccount'

/**
 * Account values for the gallery and the tests: a new account at Level 0,
 * refusals of the server with their status, and an account context whose
 * actions answer at once. Nothing here reaches the account API.
 */
export const newAccountSummary: AccountSummary = Object.freeze({
  alias: 'mika-k',
  initials: 'MK',
  level: 0,
  progressPercent: 0,
  nextRewardFreeSpins: null,
  unreadRewards: 0,
  unreadNotifications: 0,
})

export function accountAccepted(account: AccountSummary = newAccountSummary) {
  return { ok: true, data: { account } } as const satisfies AccountApiResult<AccountResponse>
}

export function accountError(
  code: AccountErrorCode,
  status: number,
  retryAfterSeconds?: number,
): AccountApiError {
  return { code, message: code, status, retryAfterSeconds }
}

export function accountRefused(
  code: AccountErrorCode,
  status: number,
  retryAfterSeconds?: number,
): AccountApiResult<never> {
  return { ok: false, error: accountError(code, status, retryAfterSeconds) }
}

/** A request that does not end, for the submitting and the loading states. */
export function neverAnswered<Value>(): Promise<Value> {
  return new Promise<Value>(() => undefined)
}

export const favouriteGameFixtures: readonly FavouriteGame[] = Object.freeze([
  {
    id: 'sweet-bonanza-1000',
    name: 'Sweet Bonanza 1000',
    supplierName: 'Pragmatic Play',
    picture: null,
  },
  { id: 'kings-jackpots', name: "King's Jackpots", supplierName: 'One Game', picture: null },
  { id: '10-001-nights', name: '10 001 Nights', supplierName: 'Red Tiger', picture: null },
])

/**
 * An account context for one state, with actions that change nothing. The
 * caller gives the text, so a client component that uses it does not import
 * a dictionary.
 */
export function createAccountContextValue(
  text: AccountText,
  overrides: Partial<AccountContextValue> = {},
): AccountContextValue {
  return {
    language: 'en',
    text,
    session: { status: 'guest' },
    favourites: { status: 'idle', gameIds: [] },
    items: { rewards: [], notifications: [] },
    itemsStatus: { rewards: 'idle', notifications: 'idle' },
    signOutState: 'idle',
    signIn: () => Promise.resolve(accountAccepted()),
    register: () => Promise.resolve(accountAccepted()),
    signOut: () => Promise.resolve(),
    saveFavourite: () => Promise.resolve({ kind: 'done' }),
    removeFavourite: () => Promise.resolve({ kind: 'done' }),
    markListRead: () => undefined,
    retrySessionCheck: () => undefined,
    retryFavourites: () => undefined,
    retryItems: () => undefined,
    dialogView: null,
    openDialog: () => undefined,
    closeDialog: () => undefined,
    readDialogOpener: () => null,
    favouritesCatalogue: null,
    setFavouritesCatalogue: () => undefined,
    ...overrides,
  }
}
