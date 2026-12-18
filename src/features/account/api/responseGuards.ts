import {
  ACCOUNT_ERROR_CODES,
  type AccountErrorCode,
  type AccountItemsResponse,
  type AccountResponse,
  type AccountSummary,
  type FavouritesResponse,
  type SessionResponse,
} from './contract'

/**
 * Checks of the answers that the page receives. The page trusts no body by
 * its type alone: an answer of another form becomes `unexpected_response`.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

export function isAccountErrorCode(value: unknown): value is AccountErrorCode {
  return typeof value === 'string' && (ACCOUNT_ERROR_CODES as readonly string[]).includes(value)
}

/** The code and the text of a refusal, or null for a body of another form. */
export function readErrorBody(
  body: unknown,
): Readonly<{ code: AccountErrorCode; message: string }> | null {
  if (!isRecord(body) || !isRecord(body.error)) {
    return null
  }
  const { code, message } = body.error
  return isAccountErrorCode(code)
    ? { code, message: typeof message === 'string' ? message : '' }
    : null
}

export function isAccountSummary(value: unknown): value is AccountSummary {
  return (
    isRecord(value) &&
    typeof value.alias === 'string' &&
    typeof value.initials === 'string' &&
    isWholeNumber(value.level) &&
    isWholeNumber(value.progressPercent) &&
    (value.nextRewardFreeSpins === null || isWholeNumber(value.nextRewardFreeSpins)) &&
    isWholeNumber(value.unreadRewards) &&
    isWholeNumber(value.unreadNotifications)
  )
}

export function isSessionResponse(value: unknown): value is SessionResponse {
  return (
    isRecord(value) &&
    (value.accounts === 'on' || value.accounts === 'off') &&
    (value.account === null || isAccountSummary(value.account))
  )
}

export function isAccountResponse(value: unknown): value is AccountResponse {
  return isRecord(value) && isAccountSummary(value.account)
}

export function isFavouritesResponse(value: unknown): value is FavouritesResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.gameIds) &&
    value.gameIds.every((gameId) => typeof gameId === 'string')
  )
}

export function isAccountItemsResponse(value: unknown): value is AccountItemsResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) => isRecord(item) && typeof item.id === 'string' && typeof item.read === 'boolean',
    )
  )
}
