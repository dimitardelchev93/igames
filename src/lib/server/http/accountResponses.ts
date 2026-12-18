import 'server-only'

import type { AccountErrorBody, AccountErrorCode } from '@/features/account/api/contract'

/**
 * The answers of the account API. Each one is private and never stored by
 * a cache. A refusal has one form: a stable code for the program and a short
 * text for a person, with no inner detail.
 */
const PRIVATE_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
})

export const ACCOUNT_ERRORS: Readonly<
  Record<AccountErrorCode, { status: number; message: string }>
> = Object.freeze({
  invalid_request: { status: 400, message: 'The request is not valid.' },
  unknown_game: { status: 400, message: 'The game is not in the catalogue.' },
  invalid_credentials: { status: 401, message: 'The alias or the password is not correct.' },
  unauthenticated: { status: 401, message: 'Sign in to continue.' },
  forbidden_origin: { status: 403, message: 'The request is not allowed.' },
  demo_account_protected: { status: 403, message: 'The demo account cannot be deleted.' },
  not_found: { status: 404, message: 'The item does not exist.' },
  alias_taken: { status: 409, message: 'The alias is taken.' },
  payload_too_large: { status: 413, message: 'The request is too large.' },
  unsupported_media_type: { status: 415, message: 'Send the request as JSON.' },
  rate_limited: { status: 429, message: 'Too many attempts. Try again later.' },
  internal_error: { status: 500, message: 'The request failed. Try again later.' },
  accounts_off: { status: 503, message: 'Accounts are not available.' },
  registration_closed: { status: 503, message: 'Registration is closed.' },
  server_busy: { status: 503, message: 'The server is busy. Try again soon.' },
})

export type AnswerOptions = Readonly<{
  cookies?: readonly string[]
  retryAfterSeconds?: number
}>

function privateHeaders(options: AnswerOptions = {}): Headers {
  const headers = new Headers(PRIVATE_HEADERS)
  for (const cookie of options.cookies ?? []) {
    headers.append('Set-Cookie', cookie)
  }
  if (options.retryAfterSeconds !== undefined) {
    headers.set('Retry-After', String(options.retryAfterSeconds))
  }
  return headers
}

export function jsonAnswer(status: number, body: unknown, options?: AnswerOptions): Response {
  return Response.json(body, { status, headers: privateHeaders(options) })
}

export function noContentAnswer(options?: AnswerOptions): Response {
  return new Response(null, { status: 204, headers: privateHeaders(options) })
}

export function errorAnswer(code: AccountErrorCode, options?: AnswerOptions): Response {
  const { status, message } = ACCOUNT_ERRORS[code]
  const body: AccountErrorBody = { error: { code, message } }
  return jsonAnswer(status, body, options)
}
