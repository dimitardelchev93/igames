'use client'

import type { ReactNode } from 'react'

import { Dialog } from '@/components/ui/Dialog'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { getPictureSrcSet, pickPictureVariant } from '@/features/games/utils/pictureSources'

import styles from './GameDetailsDialog.module.scss'

/**
 * Another view of the same dialog, for example "Sign in to save" of the
 * accounts task. While it shows, it replaces the title, the body and the
 * actions; the dialog stays open and focus moves to the new view.
 */
export type GameDetailsView = Readonly<{
  title: string
  body: ReactNode
  actions?: ReactNode
  /** Escape calls it in place of a close, for example to go back to the details. */
  onBack?: () => void
}>

export type GameDetailsDialogProps = Readonly<{
  /** The named slot of the save action, below the details. */
  saveAction?: ReactNode
  /** A view that replaces the details while it is set. */
  view?: GameDetailsView | null
}>

/**
 * The details of a game: its picture, name, supplier and categories, in a
 * compact dialog. It has no game launch. The game is in the address
 * (`game=<id>`), so a reload or a change of language keeps it open.
 */
export function GameDetailsDialog({ saveAction, view }: GameDetailsDialogProps) {
  const { catalogue, text, openGame, closeGameDetails } = useCatalogue()
  const picture = openGame ? catalogue.pictures[openGame.pictureId] : undefined
  const supplier = catalogue.suppliers.find(({ id }) => id === openGame?.supplierId)
  const categories = catalogue.categories.filter(({ id }) => openGame?.categoryIds.includes(id))

  return (
    <Dialog
      open={openGame !== null}
      onClose={closeGameDetails}
      onEscape={view?.onBack}
      title={view?.title ?? openGame?.name ?? ''}
      closeLabel={text.closeDetails}
      placement="center"
      actions={view ? view.actions : saveAction}
    >
      {view ? (
        view.body
      ) : openGame ? (
        <div className={styles.details}>
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element -- the prepared files are the srcset
            <img
              className={styles.picture}
              src={pickPictureVariant(picture, picture.width).src}
              srcSet={getPictureSrcSet(picture)}
              sizes={`${pickPictureVariant(picture, 0).width}px`}
              width={picture.width}
              height={picture.height}
              alt=""
            />
          ) : null}
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt className={styles.term}>{text.detailsSupplier}</dt>
              <dd className={styles.value}>{supplier?.name}</dd>
            </div>
            {categories.length > 0 ? (
              <div className={styles.fact}>
                <dt className={styles.term}>{text.detailsCategories}</dt>
                <dd className={styles.value}>
                  <ul className={styles.categories}>
                    {categories.map((category) => (
                      <li key={category.id}>{category.name}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}
    </Dialog>
  )
}
