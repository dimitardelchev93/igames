import type { Metadata } from 'next'

import { GamesHeading } from '@/features/games/components/GamesHeading'
import { GamesPageShell } from '@/features/games/components/GamesPageShell'

export const metadata: Metadata = {
  title: 'Casino Games',
}

export default function GamesPage() {
  return (
    <GamesPageShell>
      <GamesHeading />
    </GamesPageShell>
  )
}
