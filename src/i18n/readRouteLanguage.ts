import { notFound } from 'next/navigation'

import { isLanguage, type Language } from './languages'

/**
 * The language of a page route from its `lang` parameter. The proxy sends
 * only `en` and `fi` to the routes; another value stops at the not-found
 * page.
 */
export async function readRouteLanguage(params: Promise<{ lang: string }>): Promise<Language> {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  return lang
}
