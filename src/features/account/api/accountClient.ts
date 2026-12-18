import {
  ACCOUNT_API_PATHS,
  ACCOUNT_REQUEST_HEADER,
  ACCOUNT_REQUEST_HEADER_VALUE,
  ACCOUNT_SESSION_HINT_COOKIE,
  accountItemReadPath,
  favouriteGamePath,
  type AccountClientErrorCode,
  type AccountErrorCode,
  type AccountItemsResponse,
  type AccountResponse,
  type CredentialsRequest,
  type DeleteAccountRequest,
  type FavouritesResponse,
  type SessionResponse,
} from './contract'
import {
  isAccountItemsResponse,
  isAccountResponse,
  isFavouritesResponse,
  isSessionResponse,
  readErrorBody,
} from './responseGuards'

/**
 * The typed client of the account API for the page. Each function returns a
 * result and never throws on a refusal or a network fault, so the caller
 * handles each case by its code. It has no React, no state and no storage:
 * the session is in an HttpOnly cookie that the browser sends by itself.
 */
export type AccountApiError = Readonly<{
  code: AccountErrorCode | AccountClientErrorCode
  message: string
  /** The HTTP status, or 0 when no answer arrived. */
  status: number
  /** The seconds of a `Retry-After` header, on `rate_limited` and `server_busy`. */
  retryAfterSeconds?: number
}>

export type AccountApiResult<Data> =
  Readonly<{ ok: true; data: Data }> | Readonly<{ ok: false; error: AccountApiError }>

export type AccountRequestOptions = Readonly<{
  /** Cancels the request, for example after sign-out or when a newer request starts. */
  signal?: AbortSignal
}>

type RequestPlan<Data> = Readonly<{
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  path: string
  body?: unknown
  readData: (body: unknown) => Data | null
}>

const NO_DATA = (): undefined => undefined

function clientError(code: AccountClientErrorCode, status: number): AccountApiResult<never> {
  const message =
    code === 'network_error'
      ? 'The server could not be reached.'
      : 'The server sent an unexpected answer.'
  return { ok: false, error: { code, message, status } }
}

/** The whole seconds of a `Retry-After` header, or null with no usable header. */
function readRetryAfterSeconds(response: Response): number | null {
  const header = response.headers.get('Retry-After')
  const seconds = header === null || !/^\d+$/.test(header.trim()) ? NaN : Number(header)
  return Number.isSafeInteger(seconds) ? seconds : null
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined
  }
  try {
    return (await response.json()) as unknown
  } catch {
    return undefined
  }
}

async function requestAccountApi<Data>(
  plan: RequestPlan<Data>,
  options: AccountRequestOptions = {},
): Promise<AccountApiResult<Data>> {
  const headers = new Headers({ Accept: 'application/json' })
  if (plan.method !== 'GET') {
    headers.set(ACCOUNT_REQUEST_HEADER, ACCOUNT_REQUEST_HEADER_VALUE)
  }
  if (plan.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(plan.path, {
      method: plan.method,
      headers,
      body: plan.body === undefined ? undefined : JSON.stringify(plan.body),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: options.signal,
    })
  } catch {
    return clientError('network_error', 0)
  }

  const body = await readBody(response)
  if (!response.ok) {
    const refusal = readErrorBody(body)
    const retryAfterSeconds = readRetryAfterSeconds(response)
    return refusal
      ? {
          ok: false,
          error: {
            ...refusal,
            status: response.status,
            ...(retryAfterSeconds === null ? {} : { retryAfterSeconds }),
          },
        }
      : clientError('unexpected_response', response.status)
  }
  const data = plan.readData(body)
  return data === null ? clientError('unexpected_response', response.status) : { ok: true, data }
}

function readValid<Data>(guard: (value: unknown) => value is Data) {
  return (body: unknown): Data | null => (guard(body) ? body : null)
}

/** True when the page holds the session hint cookie, so a session can exist. */
export function hasAccountSessionHint(cookieText: string): boolean {
  return cookieText.split(';').some((pair) => pair.trim() === `${ACCOUNT_SESSION_HINT_COOKIE}=1`)
}

export function readAccountSession(
  options?: AccountRequestOptions,
): Promise<AccountApiResult<SessionResponse>> {
  return requestAccountApi(
    { method: 'GET', path: ACCOUNT_API_PATHS.session, readData: readValid(isSessionResponse) },
    options,
  )
}

export function registerAccount(
  credentials: CredentialsRequest,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<AccountResponse>> {
  return requestAccountApi(
    {
      method: 'POST',
      path: ACCOUNT_API_PATHS.register,
      body: credentials,
      readData: readValid(isAccountResponse),
    },
    options,
  )
}

export function signInAccount(
  credentials: CredentialsRequest,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<AccountResponse>> {
  return requestAccountApi(
    {
      method: 'POST',
      path: ACCOUNT_API_PATHS.signIn,
      body: credentials,
      readData: readValid(isAccountResponse),
    },
    options,
  )
}

export function signOutAccount(
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'POST', path: ACCOUNT_API_PATHS.signOut, readData: NO_DATA },
    options,
  )
}

export function deleteAccount(
  request: DeleteAccountRequest,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'POST', path: ACCOUNT_API_PATHS.deleteAccount, body: request, readData: NO_DATA },
    options,
  )
}

export function listFavouriteGameIds(
  options?: AccountRequestOptions,
): Promise<AccountApiResult<FavouritesResponse>> {
  return requestAccountApi(
    {
      method: 'GET',
      path: ACCOUNT_API_PATHS.favourites,
      readData: readValid(isFavouritesResponse),
    },
    options,
  )
}

/** "Put this game in the list": safe to repeat, never a toggle. */
export function saveFavouriteGame(
  gameId: string,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'PUT', path: favouriteGamePath(gameId), readData: NO_DATA },
    options,
  )
}

/** "Remove this game from the list": safe to repeat. */
export function removeFavouriteGame(
  gameId: string,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'DELETE', path: favouriteGamePath(gameId), readData: NO_DATA },
    options,
  )
}

export function listRewards(
  options?: AccountRequestOptions,
): Promise<AccountApiResult<AccountItemsResponse>> {
  return requestAccountApi(
    { method: 'GET', path: ACCOUNT_API_PATHS.rewards, readData: readValid(isAccountItemsResponse) },
    options,
  )
}

export function listNotifications(
  options?: AccountRequestOptions,
): Promise<AccountApiResult<AccountItemsResponse>> {
  return requestAccountApi(
    {
      method: 'GET',
      path: ACCOUNT_API_PATHS.notifications,
      readData: readValid(isAccountItemsResponse),
    },
    options,
  )
}

export function markRewardRead(
  itemId: string,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'PUT', path: accountItemReadPath('reward', itemId), readData: NO_DATA },
    options,
  )
}

export function markNotificationRead(
  itemId: string,
  options?: AccountRequestOptions,
): Promise<AccountApiResult<undefined>> {
  return requestAccountApi(
    { method: 'PUT', path: accountItemReadPath('notification', itemId), readData: NO_DATA },
    options,
  )
}
