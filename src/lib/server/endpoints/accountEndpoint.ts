import 'server-only'

import { logAccountsWarning } from '../accountsLog'
import { errorAnswer } from '../http/accountResponses'
import { readClientAddress } from '../http/clientAddress'
import { readRequestCookie } from '../http/requestCookies'
import { isSameOriginWrite } from '../http/requestGuard'
import { getAccountRuntime, type AccountRuntime } from '../runtime/accountRuntime'
import { clearedSessionCookieHeaders, sessionCookieName } from '../sessions/sessionCookies'
import type { AuthenticatedSession } from '../sessions/sessionService'

/**
 * The frame of each account endpoint. In this order it checks that accounts
 * are on, that a request that changes state comes from the site, and that a
 * private request has a session. Then the endpoint reads its input and acts.
 * An unexpected fault gives `internal_error` and a log line with no detail.
 */
export type OnRuntime = Extract<AccountRuntime, { state: 'on' }>

export type EndpointContext<Params> = Readonly<{
  request: Request
  runtime: OnRuntime
  params: Params
  clientAddress: string
}>

export type PrivateEndpointContext<Params> = EndpointContext<Params> &
  Readonly<{ session: AuthenticatedSession }>

type RouteContext<Params> = Readonly<{ params: Promise<Params> }>

export type RouteHandler<Params> = (
  request: Request,
  context: RouteContext<Params>,
) => Promise<Response>

export function readSessionToken(request: Request, runtime: OnRuntime): string | null {
  return readRequestCookie(request, sessionCookieName(runtime.cookieMode))
}

export function logUnexpectedFault(error: unknown): Response {
  logAccountsWarning(`request failed: ${error instanceof Error ? error.name : 'unknown'}`)
  return errorAnswer('internal_error')
}

/** An endpoint that runs only when accounts are on. */
export function accountEndpoint<Params = Record<string, never>>(
  options: Readonly<{ changesState: boolean }>,
  handle: (context: EndpointContext<Params>) => Response | Promise<Response>,
): RouteHandler<Params> {
  return async function handleAccountRequest(request, routeContext) {
    try {
      const runtime = await getAccountRuntime()
      if (runtime.state === 'off') {
        return errorAnswer('accounts_off')
      }
      if (options.changesState && !isSameOriginWrite(request, runtime.publicOrigin)) {
        return errorAnswer('forbidden_origin')
      }
      return await handle({
        request,
        runtime,
        params: await routeContext.params,
        clientAddress: readClientAddress(request),
      })
    } catch (error) {
      return logUnexpectedFault(error)
    }
  }
}

/**
 * An endpoint that needs a session. The server checks the session again at
 * each request, whatever the page shows. With no valid session the answer is
 * `unauthenticated`, and a cookie that is no longer valid is removed.
 */
export function privateAccountEndpoint<Params = Record<string, never>>(
  options: Readonly<{ changesState: boolean }>,
  handle: (context: PrivateEndpointContext<Params>) => Response | Promise<Response>,
): RouteHandler<Params> {
  return accountEndpoint<Params>(options, async (context) => {
    const token = readSessionToken(context.request, context.runtime)
    const session = await context.runtime.sessions.authenticate(token)
    if (!session) {
      return errorAnswer('unauthenticated', {
        cookies: token === null ? [] : clearedSessionCookieHeaders(context.runtime.cookieMode),
      })
    }
    return await handle({ ...context, session })
  })
}
