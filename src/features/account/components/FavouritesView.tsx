'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Notice } from '@/components/ui/Notice'
import { ReferenceIcon } from '@/components/ui/ReferenceIcon'
import { fillTemplate } from '@/utils/textTemplate'

import { useAccount, type FavouriteGame } from '../hooks/useAccount'
import styles from './FavouritesView.module.scss'

/**
 * The favourites of the signed-in account in the account dialog: a list of
 * the saved games, each opening its game details, with a remove button. The
 * empty list tells how to save a game; a failed read says so and offers
 * Retry. A visitor whose session ended sees that, with Log in.
 */
export function FavouritesView() {
  const { text, session, favourites, favouritesCatalogue, openDialog, retryFavourites } =
    useAccount()

  if (session.status !== 'account') {
    return (
      <div className={styles.stack}>
        <Notice tone="info">{text.sessionEnded}</Notice>
        <Button variant="secondary" onClick={() => openDialog('log-in')} data-autofocus="">
          {text.logIn}
        </Button>
      </div>
    )
  }
  if (favourites.status === 'loading' || favourites.status === 'idle') {
    return (
      <p className={styles.body} role="status">
        {text.favouritesLoading}
      </p>
    )
  }
  if (favourites.status === 'failed') {
    return (
      <div className={styles.stack}>
        <Notice tone="error">{text.favouritesFailed}</Notice>
        <Button variant="secondary" onClick={retryFavourites} data-autofocus="">
          {text.retry}
        </Button>
      </div>
    )
  }
  const games = favourites.gameIds
    .map((gameId) => favouritesCatalogue?.describeGame(gameId) ?? null)
    .filter((game): game is FavouriteGame => game !== null)
  if (games.length === 0) {
    return <p className={styles.body}>{text.favouritesEmpty}</p>
  }
  return (
    <ul className={styles.list}>
      {games.map((game) => (
        <FavouriteRow key={game.id} game={game} />
      ))}
    </ul>
  )
}

function RemoveIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function FavouriteRow({ game }: Readonly<{ game: FavouriteGame }>) {
  const { text, favouritesCatalogue, closeDialog, removeFavourite } = useAccount()
  const [removing, setRemoving] = useState(false)
  const [failed, setFailed] = useState(false)

  const openGame = () => {
    closeDialog()
    window.setTimeout(() => favouritesCatalogue?.openGame(game.id), 0)
  }
  const remove = async () => {
    if (removing) return
    setRemoving(true)
    setFailed(false)
    const result = await removeFavourite(game.id)
    setRemoving(false)
    setFailed(result.kind === 'failed')
  }

  return (
    <li className={styles.row}>
      <button type="button" className={styles.open} onClick={openGame}>
        {game.picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- the prepared files are the srcset
          <img
            className={styles.picture}
            src={game.picture.src}
            srcSet={game.picture.srcSet}
            sizes={game.picture.sizes}
            width={game.picture.width}
            height={game.picture.height}
            alt=""
          />
        ) : null}
        <span className={styles.names}>
          <span className={styles.name}>{game.name}</span>
          <span className={styles.supplier}>{game.supplierName}</span>
        </span>
        <span className={styles.chevron} aria-hidden="true">
          <ReferenceIcon name="chevronRight" />
        </span>
      </button>
      <IconButton
        variant="quiet"
        label={fillTemplate(text.removeFavourite, { game: game.name })}
        aria-busy={removing || undefined}
        onClick={() => void remove()}
      >
        <RemoveIcon />
      </IconButton>
      {failed ? (
        <div className={styles.rowMessage}>
          <Notice tone="error">{text.errors.unexpected}</Notice>
        </div>
      ) : null}
    </li>
  )
}
