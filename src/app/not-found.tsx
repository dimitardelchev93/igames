import type { Metadata } from 'next'
import Link from 'next/link'

import { PageFrame } from '@/components/layout/PageFrame'
import { gamesPagePath } from '@/config/routes'

export const metadata: Metadata = {
  title: 'Page not found',
}

export default function NotFound() {
  return (
    <PageFrame>
      <h1>Page not found</h1>
      <p>
        <Link href={gamesPagePath}>Back to Casino Games</Link>
      </p>
    </PageFrame>
  )
}
