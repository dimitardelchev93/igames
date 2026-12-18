import 'server-only'

import type { AccountResponse, AccountSummary } from '@/features/account/api/contract'

import { errorAnswer, jsonAnswer, noContentAnswer } from '../http/accountResponses'
import { readJsonObject } from '../http/jsonBody'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import { clearedSessionCookieHeaders, sessionCookieHeaders } from '../sessions/sessionCookies'
import type { IssuedSession } from '../sessions/sessionService'
import {
  accountEndpoint,
  privateAccountEndpoint,
  type EndpointContext,
  type OnRuntime,
} from './accountEndpoint'
import { readCredentialsBody, readDeleteAccountBody, type CredentialsBody } from './requestBodies'

/**
 * The endpoints that check a password: registration, sign-in and account
 * deletion. Each one reads a JSON body with exactly its fields, and each
 * refusal of a password check is the same generic answer.
 */
type HeldBack =
  Readonly<{ kind: 'rate_limited'; retryAfterSeconds: number }> | Readonly<{ kind: 'server_busy' }>

function heldBackAnswer(outcome: HeldBack): Response {
  return outcome.kind === 'rate_limited'
    ? errorAnswer('rate_limited', { retryAfterSeconds: outcome.retryAfterSeconds })
    : errorAnswer('server_busy', { retryAfterSeconds: ACCOUNT_LIMITS.hashQueueRetryAfterSeconds })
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

async function readCredentials(
  context: EndpointContext<unknown>,
): Promise<Readonly<{ credentials: CredentialsBody }> | Readonly<{ refusal: Response }>> {
  const body = await readJsonObject(context.request, ACCOUNT_LIMITS.maximumRequestBodyBytes)
  if (!body.ok) {
    return { refusal: errorAnswer(body.code) }
  }
  const credentials = readCredentialsBody(body.value)
  return credentials ? { credentials } : { refusal: errorAnswer('invalid_request') }
}

export const registerEndpoint = accountEndpoint({ changesState: true }, async (context) => {
  const input = await readCredentials(context)
  if ('refusal' in input) {
    return input.refusal
  }
  const outcome = await context.runtime.accounts.register({
    ...input.credentials,
    clientAddress: context.clientAddress,
  })
  switch (outcome.kind) {
    case 'created':
      return signedInAnswer(context.runtime, 201, outcome)
    case 'rate_limited':
    case 'server_busy':
      return heldBackAnswer(outcome)
    default:
      return errorAnswer(outcome.kind)
  }
})

export const signInEndpoint = accountEndpoint({ changesState: true }, async (context) => {
  const input = await readCredentials(context)
  if ('refusal' in input) {
    return input.refusal
  }
  const outcome = await context.runtime.accounts.signIn({
    ...input.credentials,
    clientAddress: context.clientAddress,
  })
  switch (outcome.kind) {
    case 'signed_in':
      return signedInAnswer(context.runtime, 200, outcome)
    case 'rate_limited':
    case 'server_busy':
      return heldBackAnswer(outcome)
    default:
      return errorAnswer(outcome.kind)
  }
})

/** Deletes the account of the session after a fresh password check. */
export const deleteAccountEndpoint = privateAccountEndpoint(
  { changesState: true },
  async (context) => {
    const body = await readJsonObject(context.request, ACCOUNT_LIMITS.maximumRequestBodyBytes)
    if (!body.ok) {
      return errorAnswer(body.code)
    }
    const input = readDeleteAccountBody(body.value)
    if (!input) {
      return errorAnswer('invalid_request')
    }
    const outcome = await context.runtime.accounts.deleteAccount(context.session, {
      password: input.password,
      clientAddress: context.clientAddress,
    })
    switch (outcome.kind) {
      case 'deleted':
        return noContentAnswer({ cookies: clearedSessionCookieHeaders(context.runtime.cookieMode) })
      case 'rate_limited':
      case 'server_busy':
        return heldBackAnswer(outcome)
      default:
        return errorAnswer(outcome.kind)
    }
  },
)
