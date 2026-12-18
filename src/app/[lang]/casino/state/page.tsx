import type { Metadata } from 'next'

import { gamesPagePath } from '@/config/routes'
import { getCatalogue } from '@/content/catalogueLoader'
import { GamesPage } from '@/features/games/components/GamesPage'
import { parseCatalogueAddressState } from '@/features/games/utils/catalogueAddressState'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { localizedRoute } from '@/i18n/languageAddress'
import { readRouteLanguage } from '@/i18n/routeLanguage'

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/casino/state'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return {
    title: getDictionary(language).common.pageNames.games,
    alternates: { canonical: localizedRoute(gamesPagePath, language) },
    robots: { index: false, follow: true },
  }
}

/**
 * The Games page for an address with catalogue parameters, rendered on the
 * server for each request. The language proxy serves it at the Games page
 * address and sends a direct visit to this path back to the Games page.
 */
export default async function GamesStateRoute({
  params,
  searchParams,
}: PageProps<'/[lang]/casino/state'>) {
  const language = await readRouteLanguage(params)
  const catalogue = await getCatalogue(language)
  const initialState = parseCatalogueAddressState(await searchParams, catalogue)
  return <GamesPage language={language} catalogue={catalogue} initialState={initialState} />
}
