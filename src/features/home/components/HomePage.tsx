import Link from 'next/link'

import { SimplePage } from '@/components/layout/SimplePage'
import { gamesPagePath } from '@/config/routes'

/**
 * The home page. Its link to the Games page is in the server HTML, so a check
 * of the site address finds the words "Casino Games".
 */
export function HomePage() {
  return (
    <SimplePage name="Homepage">
      <p>
        <Link href={gamesPagePath}>Casino Games</Link>
      </p>
    </SimplePage>
  )
}
