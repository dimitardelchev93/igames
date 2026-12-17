import type { Metadata } from 'next'

import { ComponentGallery } from '@/gallery/ComponentGallery'

export const metadata: Metadata = {
  title: 'Component gallery',
  robots: { index: false, follow: false },
}

export default function GalleryPage() {
  return <ComponentGallery />
}
