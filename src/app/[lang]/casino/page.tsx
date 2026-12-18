import type { Metadata } from 'next'

import { gamesPagePath } from '@/config/routes'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { GamesHeading } from '@/features/games/components/GamesHeading'
import { GamesPageShell } from '@/features/games/components/GamesPageShell'
import { getDictionary } from '@/i18n/getDictionary'
import { readRouteLanguage } from '@/i18n/readRouteLanguage'

export async function generateMetadata({ params }: PageProps<'/[lang]/casino'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return { title: getDictionary(language).common.pageNames.games }
}

export default async function GamesPage({ params }: PageProps<'/[lang]/casino'>) {
  const language = await readRouteLanguage(params)
  return (
    <GamesPageShell footer={<SiteFooter language={language} pagePath={gamesPagePath} />}>
      <GamesHeading>{getDictionary(language).common.pageNames.games}</GamesHeading>
    </GamesPageShell>
  )
}
