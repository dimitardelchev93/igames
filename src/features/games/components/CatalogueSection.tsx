'use client'

import { type ReactNode, useRef, useState } from 'react'

import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { useFilterPresentation } from '@/features/games/hooks/useFilterPresentation'
import type { GameId } from '@/features/games/types/catalogue'
import { countedText } from '@/utils/textTemplate'

import { CatalogueFrame } from './CatalogueFrame'
import styles from './CatalogueSection.module.scss'
import { EmptyResults } from './EmptyResults'
import { FilterSidebar } from './FilterSidebar'
import { FilterToolbar } from './FilterToolbar'
import { GameDetailsDialog } from './GameDetailsDialog'
import { GameGrid } from './GameGrid'
import { LoadMoreButton } from './LoadMoreButton'

type CatalogueSectionProps = Readonly<{
  /** The h1 of the page, rendered on the server. A gallery specimen has none. */
  heading?: ReactNode
  /**
   * The game details dialog. The page composition gives one with its save
   * action; the default has none.
   */
  gameDetails?: ReactNode
}>

/**
 * The catalogue region: it fills the slots of the catalogue frame. The
 * results and Load More share one panel, painted in two parts that meet,
 * because they are two slots of the frame.
 */
export function CatalogueSection({
  heading,
  gameDetails = <GameDetailsDialog />,
}: CatalogueSectionProps) {
  const { results, text, language, announcement, filterFormOpen, closeFilterForm } = useCatalogue()
  const sidebar = useRef<HTMLElement>(null)
  const filtersButton = useRef<HTMLButtonElement>(null)
  const [focusGameId, setFocusGameId] = useState<GameId | null>(null)
  const { focusAfterDialog } = useFilterPresentation({
    sidebar,
    filtersButton,
    filterFormOpen,
    closeFilterForm,
  })

  return (
    <CatalogueFrame
      heading={heading}
      sidebar={<FilterSidebar sidebarRef={sidebar} />}
      toolbar={<FilterToolbar filtersButtonRef={filtersButton} returnFocus={focusAfterDialog} />}
      results={
        <div className={styles.results}>
          <p className={styles.count}>{countedText(text.resultCount, results.total, language)}</p>
          {results.total === 0 ? (
            <EmptyResults />
          ) : (
            <GameGrid focusGameId={focusGameId} onFocused={() => setFocusGameId(null)} />
          )}
          <p className={styles.announcement} role="status">
            {announcement}
          </p>
          {gameDetails}
        </div>
      }
      loadMore={
        <div className={styles.loadMore}>
          <LoadMoreButton
            onLoaded={(firstNewIndex) => setFocusGameId(results.games[firstNewIndex]?.id ?? null)}
          />
        </div>
      }
    />
  )
}
