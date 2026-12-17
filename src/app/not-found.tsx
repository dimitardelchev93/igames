import Link from 'next/link'

import { GamesPageShell } from '@/features/games/components/GamesPageShell'

export default function NotFound() {
  return (
    <GamesPageShell>
      <h1>Page not found</h1>
      <p>
        <Link href="/">Back to Casino Games</Link>
      </p>
    </GamesPageShell>
  )
}
