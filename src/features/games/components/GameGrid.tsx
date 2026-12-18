'use client'

import { useEffect, useRef } from 'react'

import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import type { GameId } from '@/features/games/types/catalogue'

import styles from './GameGrid.module.scss'
import { GameTile } from './GameTile'

/**
 * The tiles of the first row at the widest grid load at once; each later
 * tile loads when it comes near the window.
 */
const earlyTileCount = 5

type GameGridProps = Readonly<{
  /** A tile that takes focus after it renders: the first new tile after Load More. */
  focusGameId: GameId | null
  onFocused: () => void
}>

/**
 * The visible games as a list of tiles. The column count comes from the
 * width of the `game-grid` container. Load More adds tiles below; the tiles
 * that show stay in place.
 */
export function GameGrid({ focusGameId, onFocused }: GameGridProps) {
  const { catalogue, filters, results, text, openGameDetails, addressFor } = useCatalogue()
  const links = useRef(new Map<GameId, HTMLAnchorElement>())

  useEffect(() => {
    if (focusGameId === null) return
    links.current.get(focusGameId)?.focus()
    onFocused()
  }, [focusGameId, onFocused])

  return (
    <ul className={styles.grid} aria-label={text.gamesLabel}>
      {results.visible.map((game, index) => {
        const picture = catalogue.pictures[game.pictureId]
        if (!picture) return null
        return (
          <li key={game.id} className={styles.item}>
            <GameTile
              game={game}
              picture={picture}
              href={addressFor(filters, game.id)}
              onOpen={() => openGameDetails(game.id)}
              loadsEarly={index < earlyTileCount}
              linkRef={(link) => {
                if (link) links.current.set(game.id, link)
                else links.current.delete(game.id)
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}
