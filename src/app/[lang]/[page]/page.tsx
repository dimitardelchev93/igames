import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { SimplePage } from '@/components/layout/SimplePage'
import { findSimplePageKey, simplePages, type SimplePageKey } from '@/config/routes'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { getDictionary } from '@/i18n/getDictionary'
import { readRouteLanguage } from '@/i18n/readRouteLanguage'

/**
 * Only the addresses of the simple pages exist, in each language. Any other
 * address is not a route, so the global not-found page answers it with 404.
 */
export const dynamicParams = false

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
      header={<SiteNavigation language={language} pagePath={simplePages[key].path} />}
      footer={<SiteFooter language={language} pagePath={simplePages[key].path} />}
    />
  )
}
