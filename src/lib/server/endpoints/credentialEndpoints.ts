import 'server-only'

import type {
  AccountErrorCode,
  AccountResponse,
  AccountSummary,
} from '@/features/account/api/contract'

import type { HeldBackOutcome } from '../accounts/accountService'
import { errorAnswer, jsonAnswer, noContentAnswer } from '../http/accountResponses'
import { readJsonObject } from '../http/jsonBody'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import { clearedSessionCookieHeaders, sessionCookieHeaders } from '../sessions/sessionCookies'
import type { IssuedSession } from '../sessions/sessionService'
import { accountEndpoint, privateAccountEndpoint, type OnRuntime } from './accountEndpoint'
import { readCredentialsBody, readDeleteAccountBody } from './requestBodies'

/**
 * The endpoints that check a password: registration, sign-in and account
 * deletion. Each one reads a JSON body with exactly its fields, and each
 * refusal of a password check is the same generic answer.
 */
/**
 * The answer of each refused outcome: a held-back request says when to try again.
 */
function refusalAnswer(
  outcome: HeldBackOutcome | Readonly<{ kind: Exclude<AccountErrorCode, HeldBackOutcome['kind']> }>,
): Response {
  switch (outcome.kind) {
    case 'rate_limited':
      return errorAnswer('rate_limited', { retryAfterSeconds: outcome.retryAfterSeconds })
    case 'server_busy':
      return errorAnswer('server_busy', {
        retryAfterSeconds: ACCOUNT_LIMITS.hashQueueRetryAfterSeconds,
      })
    default:
      return errorAnswer(outcome.kind)
  }
}

function signedInAnswer(
  runtime: OnRuntime,
  status: 200 | 201,
  outcome: Readonly<{ account: AccountSummary; session: IssuedSession }>,
): Response {
  const body: AccountResponse = { account: outcome.account }
  return jsonAnswer(status, body, {
    cookies: sessionCookieHeaders({
      mode: runtime.cookieMode,
      token: outcome.session.token,
      maxAgeSeconds: outcome.session.maxAgeSeconds,
    }),
  })
}

/**
 * Reads a JSON body of exactly one form, or gives the refusal to send.
 */
async function readBody<Body>(
  request: Request,
  readFields: (value: Readonly<Record<string, unknown>>) => Body | null,
): Promise<Readonly<{ body: Body }> | Readonly<{ refusal: Response }>> {
  const json = await readJsonObject(request, ACCOUNT_LIMITS.maximumRequestBodyBytes)
  if (!json.ok) {
    return { refusal: errorAnswer(json.code) }
  }
  const body = readFields(json.value)
  return body ? { body } : { refusal: errorAnswer('invalid_request') }
}

export const registerEndpoint = accountEndpoint({ changesState: true }, async (context) => {
  const input = await readBody(context.request, readCredentialsBody)
  if ('refusal' in input) {
    return input.refusal
  }
  const outcome = await context.runtime.accounts.register({
    ...input.body,
    clientAddress: context.clientAddress,
  })
  return outcome.kind === 'created'
    ? signedInAnswer(context.runtime, 201, outcome)
    : refusalAnswer(outcome)
})

export const signInEndpoint = accountEndpoint({ changesState: true }, async (context) => {
  const input = await readBody(context.request, readCredentialsBody)
  if ('refusal' in input) {
    return input.refusal
  }
  const outcome = await context.runtime.accounts.signIn({
    ...input.body,
    clientAddress: context.clientAddress,
  })
  return outcome.kind === 'signed_in'
    ? signedInAnswer(context.runtime, 200, outcome)
    : refusalAnswer(outcome)
})

/** Deletes the account of the session after a fresh password check. */
export const deleteAccountEndpoint = privateAccountEndpoint(
  { changesState: true },
  async (context) => {
    const input = await readBody(context.request, readDeleteAccountBody)
    if ('refusal' in input) {
      return input.refusal
    }
    const outcome = await context.runtime.accounts.deleteAccount(context.session, {
      password: input.body.password,
      clientAddress: context.clientAddress,
    })
    return outcome.kind === 'deleted'
      ? noContentAnswer({ cookies: clearedSessionCookieHeaders(context.runtime.cookieMode) })
      : refusalAnswer(outcome)
  },
)
