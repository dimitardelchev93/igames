import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { SimplePage } from '@/components/layout/SimplePage'
import { type SimplePage as SimplePageRoute, simplePages } from '@/config/routes'

/**
 * Only the addresses of the simple pages exist. Any other address returns 404.
 */
export const dynamicParams = false

function findSimplePage(segment: string): SimplePageRoute | undefined {
  return Object.values(simplePages).find(({ path }) => path === `/${segment}`)
}

export function generateStaticParams() {
  return Object.values(simplePages).map(({ path }) => ({ page: path.slice(1) }))
}

export async function generateMetadata({ params }: PageProps<'/[page]'>): Promise<Metadata> {
  const { page } = await params
  return { title: findSimplePage(page)?.name }
}

export default async function SimplePageRoute({ params }: PageProps<'/[page]'>) {
  const { page } = await params
  const simplePage = findSimplePage(page)
  if (!simplePage) {
    notFound()
  }
  return <SimplePage name={simplePage.name} />
}
