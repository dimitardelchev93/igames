import type { Metadata } from 'next'

import { homePagePath } from '@/config/routes'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { HomePage } from '@/features/home/components/HomePage'
import { getDictionary } from '@/i18n/getDictionary'
import { readRouteLanguage } from '@/i18n/readRouteLanguage'

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return { title: getDictionary(language).common.pageNames.home }
}

export default async function HomeRoute({ params }: PageProps<'/[lang]'>) {
  const language = await readRouteLanguage(params)
  return (
    <HomePage
      language={language}
      header={<SiteNavigation language={language} pagePath={homePagePath} />}
      footer={<SiteFooter language={language} pagePath={homePagePath} />}
    />
  )
}
