import type { Metadata } from 'next'

import { pushPotsPagePath } from '@/config/routes'
import { AccountActions } from '@/features/account/components/AccountActions'
import { SignInActions } from '@/features/account/components/SignInActions'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { PromotionDetailsPage } from '@/features/promotions/components/PromotionDetailsPage'
import { readPromotionDetails } from '@/features/promotions/utils/promotionDetails'
import { readRouteLanguage } from '@/i18n/routeLanguage'

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/promotions/push-pots'>): Promise<Metadata> {
  const { text } = await readPromotionDetails('push-pots', await readRouteLanguage(params))
  return { title: text.heading, description: text.description }
}

export default async function PushPotsRoute({ params }: PageProps<'/[lang]/promotions/push-pots'>) {
  const language = await readRouteLanguage(params)
  const { text, art } = await readPromotionDetails('push-pots', language)
  return (
    <PromotionDetailsPage
      language={language}
      text={text}
      art={art}
      header={
        <SiteNavigation
          language={language}
          pagePath={pushPotsPagePath}
          accountActions={<AccountActions />}
          signInActions={<SignInActions />}
        />
      }
      footer={<SiteFooter language={language} pagePath={pushPotsPagePath} />}
    />
  )
}
