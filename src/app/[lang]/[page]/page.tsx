import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { SimplePage } from '@/components/layout/SimplePage'
import { findSimplePageKey, simplePages, type SimplePageKey } from '@/config/routes'
import { AccountActions } from '@/features/account/components/AccountActions'
import { SignInActions } from '@/features/account/components/SignInActions'
import { AccountGate } from '@/features/account/components/AccountGate'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { readRouteLanguage } from '@/i18n/routeLanguage'

/**
 * Only the addresses of the simple pages exist, in each language. Any other
 * address is not a route, so the global not-found page answers it with 404.
 */
export const dynamicParams = false

/**
 * The simple pages that show the account gate to a guest while accounts are
 * on. Each stays a simple page: the gate adds one notice and one Log in
 * button in the slot below the heading, so the heading does not move when
 * the gate appears after the session check.
 */
const pagesThatNeedAnAccount: readonly SimplePageKey[] = ['deposit', 'banking', 'profile']

export function generateStaticParams() {
  return Object.values(simplePages).map(({ path }) => ({ page: path.slice(1) }))
}

async function readSimplePage(params: PageProps<'/[lang]/[page]'>['params']) {
  const language = await readRouteLanguage(params)
  const key: SimplePageKey | undefined = findSimplePageKey((await params).page)
  if (!key) notFound()
  return { language, key, name: getDictionary(language).common.pageNames[key] }
}

export async function generateMetadata({ params }: PageProps<'/[lang]/[page]'>): Promise<Metadata> {
  return { title: (await readSimplePage(params)).name }
}

export default async function SimplePageRoute({ params }: PageProps<'/[lang]/[page]'>) {
  const { language, key, name } = await readSimplePage(params)
  return (
    <SimplePage
      name={name}
      header={
        <SiteNavigation
          language={language}
          pagePath={simplePages[key].path}
          accountActions={<AccountActions />}
          signInActions={<SignInActions />}
        />
      }
      footer={<SiteFooter language={language} pagePath={simplePages[key].path} />}
      {...(pagesThatNeedAnAccount.includes(key) ? { slot: <AccountGate /> } : {})}
    />
  )
}
