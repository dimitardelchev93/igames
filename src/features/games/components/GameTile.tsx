'use client'

import type { Route } from 'next'
import type { MouseEvent, Ref } from 'react'

import { Badge } from '@/components/ui/Badge'
import type { Game, Picture } from '@/features/games/types/catalogue'
import { isPlainPrimaryClick } from '@/features/games/utils/linkClicks'
import { getPictureSrcSet, pickPictureVariant } from '@/features/games/utils/pictureSources'

import styles from './GameTile.module.scss'

/**
 * No tile is wider than 210 px from a 600 px window, where four or five
 * columns show, and below it a tile takes at most half the window. With the
 * two prepared widths, 240 px and 330 px, the browser picks the smaller one
 * at the reference width and the larger one on a dense or narrow screen.
 */
export const gameTileSizes = '(min-width: 600px) 210px, 50vw'

type GameTileProps = Readonly<{
  game: Game
  picture: Picture
  /** The address that opens this game's details, for a click with no script. */
  href: Route
  onOpen: () => void
  /** True for the first row of the first page: its pictures load at once. */
  loadsEarly: boolean
  linkRef?: Ref<HTMLAnchorElement>
}>

/**
 * A game tile: the picture in its frame, as a link that opens the details
 * dialog. The picture holds the game title, so its text alternative is the
 * game name, which is also the name of the link. A repeated picture shows its
 * number on the tile; the name says it too, so the number is hidden from
 * screen readers.
 */
export function GameTile({ game, picture, href, onOpen, loadsEarly, linkRef }: GameTileProps) {
  const fallback = pickPictureVariant(picture, picture.width)

  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainPrimaryClick(event)) return
    event.preventDefault()
    onOpen()
  }

  return (
    <a
      ref={linkRef}
      href={href}
      className={styles.tile}
      aria-haspopup="dialog"
      data-game-id={game.id}
      onClick={open}
    >
      <span className={styles.art}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the two prepared files are the srcset */}
        <img
          className={styles.picture}
          src={fallback.src}
          srcSet={getPictureSrcSet(picture)}
          sizes={gameTileSizes}
          width={picture.width}
          height={picture.height}
          alt={game.name}
          loading={loadsEarly ? 'eager' : 'lazy'}
          decoding="async"
        />
      </span>
      {game.repeat === null ? null : <Badge count={game.repeat} className={styles.repeat} />}
    </a>
  )
}
