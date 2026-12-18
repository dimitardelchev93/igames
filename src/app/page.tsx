import type { Metadata } from 'next'

import { HomePage } from '@/features/home/components/HomePage'

export const metadata: Metadata = {
  title: 'Homepage',
}

export default function HomeRoute() {
  return <HomePage />
}
