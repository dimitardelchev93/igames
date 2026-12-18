'use client'

import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Dialog, dialogFocusAttribute } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { NavLink } from '@/components/ui/NavLink'
import { Notice } from '@/components/ui/Notice'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'

import styles from './DialogDemos.module.scss'
import { GalleryIcon } from './GalleryIcon'
import { demoFilterOptions, longFinnishLabels } from './utils/galleryContent'
import { Specimen, SpecimenGroup } from './Specimen'
import { gamesPageRoute } from '@/gallery/utils/galleryRoutes'

type OpenDialog = 'details' | 'menu' | 'filters' | 'finnish' | 'retry' | null
type DetailsView = 'details' | 'sign-in'

const markForFocus = { [dialogFocusAttribute]: '' }

/**
 * One demo for each placement. Only one dialog is open at a time. The game
 * details dialog changes its view to sign-in and back while it stays open.
 */
export function DialogDemos() {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null)
  const [detailsView, setDetailsView] = useState<DetailsView>('details')
  const [savedNote, setSavedNote] = useState('')
  const [retried, setRetried] = useState(false)
  const close = () => setOpenDialog(null)

  const openDetails = () => {
    setDetailsView('details')
    setSavedNote('')
    setOpenDialog('details')
  }
  const signIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSavedNote('Saved to favourites (demo: nothing is stored).')
    setDetailsView('details')
  }

  return (
    <>
      <SpecimenGroup title="placements">
        <Specimen state="center, with a view change; Escape in the sign-in view goes back (onEscape)">
          <Button variant="primary" onClick={openDetails}>
            Open game details
          </Button>
        </Specimen>
        <Specimen state="drawer, end side">
          <IconButton
            variant="plain"
            label="Open menu"
            aria-haspopup="dialog"
            onClick={() => setOpenDialog('menu')}
          >
            <GalleryIcon name="menu" />
          </IconButton>
        </Specimen>
        <Specimen state="sheet-then-drawer, start side">
          <Button variant="secondary" onClick={() => setOpenDialog('filters')}>
            Open filters
          </Button>
        </Specimen>
        <Specimen state="center, long Finnish text">
          <Button variant="secondary" onClick={() => setOpenDialog('finnish')}>
            Avaa asetukset
          </Button>
        </Specimen>
        <Specimen state="center: the view removes the focused control (Retry); focus goes to the title">
          <Button
            variant="secondary"
            onClick={() => {
              setRetried(false)
              setOpenDialog('retry')
            }}
          >
            Open a failed list
          </Button>
        </Specimen>
      </SpecimenGroup>

      <Dialog
        open={openDialog === 'details'}
        onClose={close}
        title={detailsView === 'details' ? 'Demo game' : 'Sign in to save Demo game'}
        closeLabel="Close"
        placement="center"
        closeOnBackdropClick={detailsView === 'details'}
        onEscape={detailsView === 'sign-in' ? () => setDetailsView('details') : undefined}
      >
        {detailsView === 'details' ? (
          <div className={styles.view}>
            <p>A demo game for the dialog. The page behind keeps its state.</p>
            <div className={styles.noticeSlot}>
              {savedNote ? <Notice tone="info">{savedNote}</Notice> : null}
            </div>
            <Button variant="primary" onClick={() => setDetailsView('sign-in')} {...markForFocus}>
              Save to favourites
            </Button>
          </div>
        ) : (
          <form className={styles.view} onSubmit={signIn}>
            <p>
              Sign in to save this game. A click outside does not close this view, and Escape goes
              back to the details.
            </p>
            <TextField
              label="Alias"
              name="alias"
              autoComplete="off"
              required
              className={styles.field}
              {...markForFocus}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="off"
              required
              className={styles.field}
            />
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setDetailsView('details')}>
                Back to details
              </Button>
              <Button variant="primary" type="submit">
                Sign in
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={openDialog === 'menu'}
        onClose={close}
        title="Menu"
        closeLabel="Close menu"
        placement="drawer"
        side="end"
      >
        <nav aria-label="Demo menu" className={styles.view}>
          <ul className={styles.menu}>
            {(['Casino', 'Live casino', 'Rewards'] as const).map((name) => (
              <li key={name}>
                <NavLink href={gamesPageRoute} placement="menu" current={name === 'Casino'}>
                  {name}
                </NavLink>
              </li>
            ))}
          </ul>
          <Button variant="primary">Deposit</Button>
        </nav>
      </Dialog>

      <Dialog
        open={openDialog === 'filters'}
        onClose={close}
        title="Filters"
        closeLabel="Close filters"
        placement="sheet-then-drawer"
        side="start"
      >
        <form
          className={styles.view}
          onSubmit={(event) => {
            event.preventDefault()
            close()
          }}
        >
          <fieldset className={styles.options}>
            <legend>Suppliers</legend>
            {demoFilterOptions.map((option) => (
              <Checkbox key={option} name="supplier" value={option}>
                {option}
              </Checkbox>
            ))}
          </fieldset>
          <Select label="Sort" name="sort" defaultValue="Recommended" className={styles.field}>
            <option>Recommended</option>
            <option>Newest</option>
          </Select>
          <Button variant="primary" type="submit">
            Show results
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={openDialog === 'finnish'}
        onClose={close}
        title={longFinnishLabels.dialogTitle}
        closeLabel={longFinnishLabels.close}
        placement="center"
      >
        <div className={styles.view}>
          <p>{longFinnishLabels.dialogText}</p>
          <Button variant="primary" onClick={close}>
            {longFinnishLabels.word}
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={openDialog === 'retry'}
        onClose={close}
        title="Demo list"
        closeLabel="Close"
        placement="center"
      >
        <div className={styles.view}>
          {retried ? (
            <p role="status">The list is loaded again (demo: nothing is fetched).</p>
          ) : (
            <>
              <Notice tone="error">The list could not load.</Notice>
              <Button variant="secondary" onClick={() => setRetried(true)} {...markForFocus}>
                Retry
              </Button>
            </>
          )}
        </div>
      </Dialog>
    </>
  )
}
