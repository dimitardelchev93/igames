import 'server-only'

import type { SessionResponse } from '@/features/account/api/contract'

import { jsonAnswer, noContentAnswer } from '../http/accountResponses'
import { getAccountRuntime } from '../runtime/accountRuntime'
import { clearedSessionCookieHeaders } from '../sessions/sessionCookies'
import { accountEndpoint, logUnexpectedFault, readSessionToken } from './accountEndpoint'

/**
 * The session read. It never refuses: with accounts off, or with no valid
 * session, the answer is the guest state. It changes no server state; it
 * only removes a cookie that is no longer valid.
 */
export async function readSessionEndpoint(request: Request): Promise<Response> {
  try {
    const runtime = await getAccountRuntime()
    if (runtime.state === 'off') {
      const body: SessionResponse = { accounts: 'off', account: null }
      return jsonAnswer(200, body)
    }
    const token = readSessionToken(request, runtime)
    const session = await runtime.sessions.authenticate(token)
    const body: SessionResponse = {
      accounts: 'on',
      account: session ? runtime.accounts.summary(session) : null,
    }
    const cookies =
      token !== null && !session ? clearedSessionCookieHeaders(runtime.cookieMode) : []
    return jsonAnswer(200, body, { cookies })
  } catch (error) {
    return logUnexpectedFault(error)
  }
}

/** Ends this session on the server and removes both cookies; safe with no session. */
export const signOutEndpoint = accountEndpoint({ changesState: true }, async (context) => {
  await context.runtime.sessions.end(readSessionToken(context.request, context.runtime))
  return noContentAnswer({ cookies: clearedSessionCookieHeaders(context.runtime.cookieMode) })
})
