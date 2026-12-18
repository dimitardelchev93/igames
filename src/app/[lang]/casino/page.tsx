import type { Metadata } from 'next'

import { gamesPagePath } from '@/config/routes'
import { FooterBackdrop } from '@/features/footer/components/FooterBackdrop'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { GamesHeading } from '@/features/games/components/GamesHeading'
import { GamesPageShell } from '@/features/games/components/GamesPageShell'
import { GamesPageHeader } from '@/features/header/components/GamesPageHeader'
import { ProvidersPanel } from '@/features/providers/components/ProvidersPanel'
import { getDictionary } from '@/i18n/getDictionary'
import { readRouteLanguage } from '@/i18n/readRouteLanguage'

export async function generateMetadata({ params }: PageProps<'/[lang]/casino'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return { title: getDictionary(language).common.pageNames.games }
}

export default async function GamesPage({ params }: PageProps<'/[lang]/casino'>) {
  const language = await readRouteLanguage(params)
  return (
    <GamesPageShell
      header={<GamesPageHeader language={language} />}
      providers={<ProvidersPanel language={language} />}
      footer={<SiteFooter language={language} pagePath={gamesPagePath} />}
      footerBackdrop={<FooterBackdrop />}
    >
      <GamesHeading>{getDictionary(language).common.pageNames.games}</GamesHeading>
    </GamesPageShell>
  )
}
