import 'server-only'

import { ACCOUNT_SESSION_HINT_COOKIE } from '@/features/account/api/contract'

import type { CookieMode } from '../settings/accountSettings'

/**
 * The two cookies of a session. The session cookie holds the token: it is
 * HttpOnly, so page scripts cannot read it, host-only (no Domain), and sent
 * on same-site navigation only (SameSite=Lax). On an https origin its name
 * has the `__Host-` prefix, which the browser accepts only with Secure, Path=/
 * and no Domain. A local http run uses a plain name with no Secure.
 *
 * The hint cookie holds `1` and no secret. The page reads it to know that it
 * should ask for the session; a forged hint costs only one session read.
 */
export const SESSION_COOKIE_NAMES: Readonly<Record<CookieMode, string>> = Object.freeze({
  https: '__Host-igames-session',
  'local-http': 'igames-session',
})

export function sessionCookieName(mode: CookieMode): string {
  return SESSION_COOKIE_NAMES[mode]
}

function cookieAttributes(mode: CookieMode, maxAgeSeconds: number, httpOnly: boolean): string {
  return [
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    ...(httpOnly ? ['HttpOnly'] : []),
    ...(mode === 'https' ? ['Secure'] : []),
    'SameSite=Lax',
  ].join('; ')
}

/** The two `Set-Cookie` values of a new session. */
export function sessionCookieHeaders(options: {
  mode: CookieMode
  token: string
  maxAgeSeconds: number
}): readonly string[] {
  const { mode, token, maxAgeSeconds } = options
  return [
    `${sessionCookieName(mode)}=${token}; ${cookieAttributes(mode, maxAgeSeconds, true)}`,
    `${ACCOUNT_SESSION_HINT_COOKIE}=1; ${cookieAttributes(mode, maxAgeSeconds, false)}`,
  ]
}

/** The two `Set-Cookie` values that remove both cookies. */
export function clearedSessionCookieHeaders(mode: CookieMode): readonly string[] {
  return [
    `${sessionCookieName(mode)}=; ${cookieAttributes(mode, 0, true)}`,
    `${ACCOUNT_SESSION_HINT_COOKIE}=; ${cookieAttributes(mode, 0, false)}`,
  ]
}
