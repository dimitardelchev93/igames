import type { Metadata } from 'next'

import { homePagePath } from '@/config/routes'
import { AccountActions } from '@/features/account/components/AccountActions'
import { SignInActions } from '@/features/account/components/SignInActions'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { HomePage } from '@/features/home/components/HomePage'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { readRouteLanguage } from '@/i18n/routeLanguage'

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const language = await readRouteLanguage(params)
  return { title: getDictionary(language).common.pageNames.home }
}

export default async function HomeRoute({ params }: PageProps<'/[lang]'>) {
  const language = await readRouteLanguage(params)
  return (
    <HomePage
      language={language}
      header={
        <SiteNavigation
          language={language}
          pagePath={homePagePath}
          accountActions={<AccountActions />}
          signInActions={<SignInActions />}
        />
      }
      footer={<SiteFooter language={language} pagePath={homePagePath} />}
    />
  )
}
