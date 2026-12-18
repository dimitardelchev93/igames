import type { Metadata } from 'next'

import { PageLayoutDemo } from '@/gallery/PageLayoutDemo'

export const metadata: Metadata = {
  title: 'Page layout',
  robots: { index: false, follow: false },
}

export default function PageLayoutGalleryPage() {
  return <PageLayoutDemo />
}
