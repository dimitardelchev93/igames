import 'server-only'

import { isIP } from 'node:net'

/**
 * The address of the visitor, for the rate limits. The site has one proxy,
 * Traefik, and it appends the address of the connection that it received to
 * `X-Forwarded-For`. A visitor can write the entries on the left, but not the
 * right-most one, so only that entry is used. With no usable entry, each such
 * request shares one bucket. A CDN in front of Traefik would make the
 * right-most entry the address of the CDN: then this rule must change.
 */
export const SHARED_ADDRESS_BUCKET = 'unknown'

export function readClientAddress(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  const rightMost = forwardedFor?.split(',').at(-1)?.trim()
  return rightMost && isIP(rightMost) !== 0 ? rightMost : SHARED_ADDRESS_BUCKET
}
