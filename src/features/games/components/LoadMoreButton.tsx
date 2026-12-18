'use client'

import { Button } from '@/components/ui/Button'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withNextPage } from '@/features/games/utils/catalogueFilterChanges'

type LoadMoreButtonProps = Readonly<{
  /** Called with the index of the first new game, so its tile can take focus. */
  onLoaded: (firstNewIndex: number) => void
}>

/**
 * Adds up to one more page of games. It goes away when each result shows.
 */
export function LoadMoreButton({ onLoaded }: LoadMoreButtonProps) {
  const { catalogue, results, text, changeFilters } = useCatalogue()
  if (!results.hasMore) return null

  function loadMore() {
    const firstNewIndex = results.visible.length
    changeFilters((filters) => withNextPage(filters, catalogue), 'next-page')
    onLoaded(firstNewIndex)
  }

  return (
    <Button variant="secondary" onClick={loadMore}>
      {text.loadMore}
    </Button>
  )
}
