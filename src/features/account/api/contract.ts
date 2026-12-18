/**
 * The contract of the account API: the addresses, the request and answer
 * types, the error codes and the names that the page and the server share.
 * The route handlers and the typed client import this one file, so the two
 * sides cannot differ. It holds no secret and no server code.
 */

export const ACCOUNT_API_BASE_PATH = '/api/account'

export const ACCOUNT_API_PATHS = {
  session: `${ACCOUNT_API_BASE_PATH}/session`,
  register: `${ACCOUNT_API_BASE_PATH}/register`,
  signIn: `${ACCOUNT_API_BASE_PATH}/sign-in`,
  signOut: `${ACCOUNT_API_BASE_PATH}/sign-out`,
  deleteAccount: `${ACCOUNT_API_BASE_PATH}/delete`,
  favourites: `${ACCOUNT_API_BASE_PATH}/favourites`,
  rewards: `${ACCOUNT_API_BASE_PATH}/rewards`,
  notifications: `${ACCOUNT_API_BASE_PATH}/notifications`,
} as const

/**
 * Each request that changes state must carry this header with the value
 * `1`. A form of another site cannot send a custom header, so the header is
 * one of the checks against cross-site request forgery.
 */
export const ACCOUNT_REQUEST_HEADER = 'X-IGames-Request'
export const ACCOUNT_REQUEST_HEADER_VALUE = '1'

/**
 * A cookie with no secret that tells the page that a session can exist. The
 * page asks the session address only when the cookie is there. The session
 * cookie itself is HttpOnly and has a server-side name.
 */
export const ACCOUNT_SESSION_HINT_COOKIE = 'igames-session-hint'

export const ACCOUNT_ERROR_CODES = [
  'invalid_request',
  'unknown_game',
  'invalid_credentials',
  'unauthenticated',
  'forbidden_origin',
  'demo_account_protected',
  'not_found',
  'alias_taken',
  'payload_too_large',
  'unsupported_media_type',
  'rate_limited',
  'internal_error',
  'accounts_off',
  'registration_closed',
  'server_busy',
] as const

export type AccountErrorCode = (typeof ACCOUNT_ERROR_CODES)[number]

/** Codes that only the typed client gives: the server never sends them. */
export const ACCOUNT_CLIENT_ERROR_CODES = ['network_error', 'unexpected_response'] as const

export type AccountClientErrorCode = (typeof ACCOUNT_CLIENT_ERROR_CODES)[number]

export type AccountErrorBody = Readonly<{
  error: Readonly<{
    code: AccountErrorCode
    message: string
  }>
}>

export type AccountsSwitch = 'on' | 'off'

/** What the header and the account menu show for an account. */
export type AccountSummary = Readonly<{
  alias: string
  initials: string
  level: number
  progressPercent: number
  nextRewardFreeSpins: number | null
  unreadRewards: number
  unreadNotifications: number
}>

export type AccountItemKind = 'reward' | 'notification'

const ACCOUNT_ITEM_LIST_PATH_KEYS = {
  reward: 'rewards',
  notification: 'notifications',
} as const satisfies Record<AccountItemKind, keyof typeof ACCOUNT_API_PATHS>

/**
 * One reward or notification. The ID is a stable code: the page dictionary
 * holds the text in each language, so the API sends no display text.
 */
export type AccountItem = Readonly<{
  id: string
  read: boolean
}>

export type SessionResponse = Readonly<{
  accounts: AccountsSwitch
  account: AccountSummary | null
}>

export type CredentialsRequest = Readonly<{
  alias: string
  password: string
}>

export type DeleteAccountRequest = Readonly<{
  password: string
}>

export type AccountResponse = Readonly<{
  account: AccountSummary
}>

export type FavouritesResponse = Readonly<{
  gameIds: readonly string[]
}>

export type AccountItemsResponse = Readonly<{
  items: readonly AccountItem[]
}>

export const ALIAS_MIN_LENGTH = 3
export const ALIAS_MAX_LENGTH = 20
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

/** The characters of an alias, after lower case: letters, digits, `-` and `_`. */
export const ALIAS_PATTERN = /^[a-z0-9_-]{3,20}$/

/** The address of one game in the favourites list. */
export function favouriteGamePath(gameId: string): string {
  return `${ACCOUNT_API_PATHS.favourites}/${encodeURIComponent(gameId)}`
}

/** The address that sets the read mark of one reward or notification. */
export function accountItemReadPath(kind: AccountItemKind, itemId: string): string {
  return `${ACCOUNT_API_PATHS[ACCOUNT_ITEM_LIST_PATH_KEYS[kind]]}/${encodeURIComponent(itemId)}/read`
}
