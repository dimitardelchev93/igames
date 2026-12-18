import type { NextRequest } from 'next/server'

import { routeLanguage } from '@/i18n/languageProxy'

/**
 * The proxy of each page request. It leaves out the API routes, the files of
 * the framework and each address with a file extension, such as the site
 * icons. A Finnish address with a dot is a page address all the same: no
 * file is under `/fi`, and its 404 page needs the Finnish language header.
 */
export function proxy(request: NextRequest) {
  return routeLanguage(request)
}

export const config = {
  matcher: ['/((?!api/|api$|_next/|.*\\..*).*)', '/fi/:path*'],
}
