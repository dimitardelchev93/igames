import type { Metadata } from 'next'

import { getCatalogue } from '@/content/catalogueLoader'
import { GamesPage } from '@/features/games/components/GamesPage'
import { defaultCatalogueFilters } from '@/features/games/utils/catalogueFilters'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { readRouteLanguage } from '@/i18n/routeLanguage'

export async function generateMetadata({ params }: PageProps<'/[lang]/casino'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return { title: getDictionary(language).common.pageNames.games }
}

/**
 * The prerendered Games page: the default catalogue state. The language proxy
 * serves an address with catalogue parameters from the state route instead.
 */
export default async function GamesRoute({ params }: PageProps<'/[lang]/casino'>) {
  const language = await readRouteLanguage(params)
  return (
    <GamesPage
      language={language}
      catalogue={await getCatalogue(language)}
      initialState={{ filters: defaultCatalogueFilters, openGameId: null }}
    />
  )
}
