'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Dialog, dialogFocusAttribute, type DialogPlacement } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'

import styles from './DialogDemos.module.scss'
import { Specimen, SpecimenGroup } from './Specimen'

type SignInCopy = Readonly<{
  title: string
  text: string
  alias: string
  password: string
  action: string
  close: string
}>

const englishCopy: SignInCopy = {
  title: 'Sign in to save Rainbow Jackpots Power Lines',
  text: 'Sign in to keep this game in your favourites.',
  alias: 'Alias',
  password: 'Password',
  action: 'Log in',
  close: 'Close',
}

const finnishCopy: SignInCopy = {
  title: 'Kirjaudu sisään tallentaaksesi pelin Rainbow Jackpots Power Lines',
  text: 'Kirjaudu sisään, niin peli tallentuu suosikkeihisi.',
  alias: 'Käyttäjätunnus',
  password: 'Salasana',
  action: 'Kirjaudu sisään',
  close: 'Sulje ikkuna',
}

type SignInCase = Readonly<{
  id: string
  opener: string
  placement: DialogPlacement
  copy: SignInCopy
}>

const signInCases: readonly SignInCase[] = [
  { id: 'center', opener: 'Sign in: centre', placement: 'center', copy: englishCopy },
  { id: 'drawer', opener: 'Sign in: drawer', placement: 'drawer', copy: englishCopy },
  {
    id: 'sheet-then-drawer',
    opener: 'Sign in: sheet-then-drawer',
    placement: 'sheet-then-drawer',
    copy: englishCopy,
  },
  {
    id: 'screen-then-drawer',
    opener: 'Sign in: screen-then-drawer',
    placement: 'screen-then-drawer',
    copy: englishCopy,
  },
  { id: 'finnish', opener: 'Kirjaudu: keskellä', placement: 'center', copy: finnishCopy },
]

/**
 * A sign-in view with a long game name, two fields and an action below the
 * view, in each placement and with long Finnish labels. In a short window
 * with large text the title, the fields, the close button and the action
 * must stay reachable.
 */
export function ShortWindowDialogDemo() {
  const [openCase, setOpenCase] = useState<string | null>(null)
  const close = () => setOpenCase(null)

  return (
    <SpecimenGroup title="sign-in view in a short window">
      {signInCases.map(({ id, opener, placement, copy }) => (
        <Specimen key={id} state={`${placement}${copy === finnishCopy ? ', Finnish' : ''}`}>
          <Button variant="secondary" onClick={() => setOpenCase(id)}>
            {opener}
          </Button>
          <Dialog
            open={openCase === id}
            onClose={close}
            title={copy.title}
            closeLabel={copy.close}
            placement={placement}
            side="start"
            closeOnBackdropClick={false}
            actions={
              <Button variant="primary" type="submit" form={`sign-in-${id}`}>
                {copy.action}
              </Button>
            }
          >
            <form
              id={`sign-in-${id}`}
              className={styles.view}
              onSubmit={(event) => {
                event.preventDefault()
                close()
              }}
            >
              <p>{copy.text}</p>
              <TextField
                label={copy.alias}
                name="alias"
                autoComplete="off"
                className={styles.field}
                {...{ [dialogFocusAttribute]: '' }}
              />
              <TextField
                label={copy.password}
                name="password"
                type="password"
                autoComplete="off"
                className={styles.field}
              />
            </form>
          </Dialog>
        </Specimen>
      ))}
    </SpecimenGroup>
  )
}
