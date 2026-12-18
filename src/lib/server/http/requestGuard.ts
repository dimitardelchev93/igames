import 'server-only'

import {
  ACCOUNT_REQUEST_HEADER,
  ACCOUNT_REQUEST_HEADER_VALUE,
} from '@/features/account/api/contract'

/**
 * The checks against cross-site request forgery for each request that
 * changes state. All three must pass:
 *
 * 1. The custom header: a form or a simple request of another site cannot
 *    send it.
 * 2. `Sec-Fetch-Site`, when the browser sends it, must be `same-origin`. A
 *    sibling subdomain gives `same-site` and is refused.
 * 3. `Origin` must be present and equal the configured public origin.
 */
export function isSameOriginWrite(request: Request, publicOrigin: string): boolean {
  const { headers } = request
  if (headers.get(ACCOUNT_REQUEST_HEADER) !== ACCOUNT_REQUEST_HEADER_VALUE) {
    return false
  }
  const fetchSite = headers.get('sec-fetch-site')
  if (fetchSite !== null && fetchSite !== 'same-origin') {
    return false
  }
  return headers.get('origin') === publicOrigin
}
