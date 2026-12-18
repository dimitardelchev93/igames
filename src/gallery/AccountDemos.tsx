'use client'

import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { AccountActions } from '@/features/account/components/AccountActions'
import { AccountDialog } from '@/features/account/components/AccountDialog'
import { AccountGate } from '@/features/account/components/AccountGate'
import {
  SaveFavouriteControl,
  type SaveFavouriteState,
} from '@/features/account/components/SaveFavouriteControl'
import { SignInActions } from '@/features/account/components/SignInActions'
import { SignInToSave } from '@/features/account/components/SignInToSave'
import {
  accountError,
  accountRefused,
  createAccountContextValue,
  favouriteGameFixtures,
  neverAnswered,
  newAccountSummary,
} from '@/features/account/fixtures/accountFixtures'
import {
  AccountContext,
  type AccountContextValue,
  type AccountDialogView,
} from '@/features/account/hooks/useAccount'
import { useCredentialsForm } from '@/features/account/hooks/useCredentialsForm'
import type { AccountText, CredentialsMode } from '@/features/account/credentialsRules'

import styles from './AccountDemos.module.scss'
import { Specimen, SpecimenGroup } from './Specimen'

const signedIn = { status: 'account', account: newAccountSummary } as const

const demoCatalogue = {
  describeGame: (gameId: string) => favouriteGameFixtures.find(({ id }) => id === gameId) ?? null,
  openGame: () => undefined,
}

type DialogSpecimenProps = Readonly<{
  text: AccountText
  state: string
  opens: AccountDialogView
  overrides?: Partial<AccountContextValue>
}>

/**
 * One state of the account dialog. The button opens the real dialog with
 * an account context whose answers are fixed, so no request leaves the page.
 */
function AccountDialogSpecimen({ text, state, opens, overrides }: DialogSpecimenProps) {
  const [dialogView, setDialogView] = useState<AccountDialogView | null>(null)
  const [opener, setOpener] = useState<Element | null>(null)
  const value = createAccountContextValue(text, {
    dialogView,
    openDialog: (view) => {
      if (dialogView === null) {
        setOpener(document.activeElement)
      }
      setDialogView(view)
    },
    closeDialog: () => setDialogView(null),
    readDialogOpener: () => opener,
    ...overrides,
  })
  return (
    <Specimen state={state}>
      <AccountContext value={value}>
        <Button variant="secondary" onClick={() => value.openDialog(opens)}>
          Open
        </Button>
        <AccountDialog />
      </AccountContext>
    </Specimen>
  )
}

function StaticAccount({
  text,
  overrides,
  children,
}: Readonly<{ text: AccountText; overrides?: Partial<AccountContextValue>; children: ReactNode }>) {
  return (
    <AccountContext value={createAccountContextValue(text, overrides)}>{children}</AccountContext>
  )
}

const saveStates: readonly Readonly<{ state: SaveFavouriteState; name: string }>[] = [
  { state: 'checking', name: 'Checking: the account state is not known yet' },
  { state: 'ready', name: 'Ready' },
  { state: 'saving', name: 'Saving: a second press does nothing' },
  { state: 'saved', name: 'Saved: only after the server confirmed it' },
  { state: 'failed', name: 'Failed: the visitor stays signed in and can retry' },
]

/**
 * The "Sign in to save" view in the game details. Back and Escape go back to
 * the details; the close button and a close end the waiting save.
 */
function SignInToSaveSpecimen({ text }: Readonly<{ text: AccountText }>) {
  const [view, setView] = useState<'closed' | 'details' | 'sign-in'>('closed')
  const [mode, setMode] = useState<CredentialsMode>('log-in')
  const credentials = useCredentialsForm({
    mode,
    onModeChange: setMode,
    text,
    language: 'en',
    submit: () => neverAnswered(),
    onSucceeded: () => setView('details'),
    active: view === 'sign-in',
  })
  const signingIn = view === 'sign-in'
  return (
    <>
      <Button variant="secondary" onClick={() => setView('details')}>
        Open game details
      </Button>
      <Dialog
        open={view !== 'closed'}
        onClose={() => setView('closed')}
        onEscape={signingIn ? () => setView('details') : undefined}
        title={signingIn ? 'Sign in to save Sweet Bonanza 1000' : 'Sweet Bonanza 1000'}
        closeLabel={text.close}
        placement="center"
        closeOnBackdropClick={!signingIn}
        actions={
          signingIn ? (
            credentials.submitButton
          ) : (
            <SaveFavouriteControl
              state="ready"
              text={text}
              onSave={() => {
                setMode('log-in')
                setView('sign-in')
              }}
            />
          )
        }
      >
        {signingIn ? (
          <SignInToSave
            gameName="Sweet Bonanza 1000"
            text={text}
            onBack={() => setView('details')}
            form={credentials.form}
          />
        ) : (
          <p className={styles.body}>A demo of the details view. Save opens the sign-in view.</p>
        )}
      </Dialog>
    </>
  )
}

/**
 * The account composites in each state, with fixed answers in place of the
 * account API.
 */
export function AccountDemos({ text }: Readonly<{ text: AccountText }>) {
  return (
    <>
      <SpecimenGroup title="account dialog: Log in">
        <AccountDialogSpecimen text={text} state="Default" opens="log-in" />
        <AccountDialogSpecimen
          text={text}
          state="Validation: press Log in with empty or short fields"
          opens="log-in"
        />
        <AccountDialogSpecimen
          text={text}
          state="Wrong alias or password: type valid values and press Log in"
          opens="log-in"
          overrides={{ signIn: () => Promise.resolve(accountRefused('invalid_credentials', 401)) }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Submitting: the request does not end; a second press does nothing"
          opens="log-in"
          overrides={{ signIn: () => neverAnswered() }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Limit: too many tries, with the minutes to wait"
          opens="log-in"
          overrides={{ signIn: () => Promise.resolve(accountRefused('rate_limited', 429, 540)) }}
        />
      </SpecimenGroup>
      <SpecimenGroup title="account dialog: Create account">
        <AccountDialogSpecimen
          text={text}
          state="Default, with the hints of the fields"
          opens="create-account"
        />
        <AccountDialogSpecimen
          text={text}
          state="Alias taken"
          opens="create-account"
          overrides={{ register: () => Promise.resolve(accountRefused('alias_taken', 409)) }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Registration closed"
          opens="create-account"
          overrides={{
            register: () => Promise.resolve(accountRefused('registration_closed', 403)),
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Account created, with Continue"
          opens="created"
          overrides={{ session: signedIn }}
        />
      </SpecimenGroup>
      <SpecimenGroup title="account dialog: Favourites">
        <AccountDialogSpecimen
          text={text}
          state="Three saved games"
          opens="favourites"
          overrides={{
            session: signedIn,
            favourites: {
              status: 'ready',
              gameIds: favouriteGameFixtures.map(({ id }) => id),
            },
            favouritesCatalogue: demoCatalogue,
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Empty"
          opens="favourites"
          overrides={{
            session: signedIn,
            favourites: { status: 'ready', gameIds: [] },
            favouritesCatalogue: demoCatalogue,
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Loading"
          opens="favourites"
          overrides={{
            session: signedIn,
            favourites: { status: 'loading', gameIds: [] },
            favouritesCatalogue: demoCatalogue,
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Failed: not an empty list; Retry reads it again and focus goes to the title"
          opens="favourites"
          overrides={{
            session: signedIn,
            favourites: { status: 'failed', gameIds: [] },
            favouritesCatalogue: demoCatalogue,
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Removal failed: press Remove on a row"
          opens="favourites"
          overrides={{
            session: signedIn,
            favourites: { status: 'ready', gameIds: ['kings-jackpots'] },
            favouritesCatalogue: demoCatalogue,
            removeFavourite: () =>
              Promise.resolve({ kind: 'failed', error: accountError('server_busy', 503) }),
          }}
        />
        <AccountDialogSpecimen
          text={text}
          state="Session ended while the list was open"
          opens="favourites"
          overrides={{ session: { status: 'guest' } }}
        />
      </SpecimenGroup>
      <SpecimenGroup title="account dialog: Log out not confirmed">
        <AccountDialogSpecimen
          text={text}
          state="The sign-out answer was lost and the session still exists: Log out again"
          opens="sign-out-unconfirmed"
          overrides={{ session: { status: 'guest' }, signOutState: 'unconfirmed' }}
        />
      </SpecimenGroup>
      <SpecimenGroup title="save to favourites in the game details">
        {saveStates.map(({ state, name }) => (
          <Specimen key={state} state={name}>
            <SaveFavouriteControl state={state} text={text} onSave={() => undefined} />
          </Specimen>
        ))}
        <Specimen state="Sign in to save: Back and Escape return to the details">
          <SignInToSaveSpecimen text={text} />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="sign-in actions of the header row and the phone menu">
        <Specimen state="Signed out: Log in and Create account">
          <div className={styles.actions}>
            <StaticAccount text={text} overrides={{ session: { status: 'guest' } }}>
              <SignInActions />
            </StaticAccount>
          </div>
        </Specimen>
        <Specimen state="Service not reached (outage, not accounts off): a short note and Retry">
          <div className={styles.actions}>
            <StaticAccount text={text} overrides={{ session: { status: 'unavailable' } }}>
              <SignInActions />
            </StaticAccount>
          </div>
        </Specimen>
        <Specimen state="Log out not confirmed: Log out again in the place of Log in">
          <div className={styles.actions}>
            <StaticAccount
              text={text}
              overrides={{ session: { status: 'guest' }, signOutState: 'unconfirmed' }}
            >
              <SignInActions />
            </StaticAccount>
          </div>
        </Specimen>
        <Specimen state="Signed in: nothing">
          <div className={styles.actions}>
            <StaticAccount text={text} overrides={{ session: signedIn }}>
              <SignInActions />
            </StaticAccount>
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="account actions of the account panel">
        <Specimen state="Signed in, on a page with no catalogue: Favourites is a link, Log out below">
          <div className={styles.actions}>
            <StaticAccount text={text} overrides={{ session: signedIn }}>
              <AccountActions />
            </StaticAccount>
          </div>
        </Specimen>
        <Specimen state="Signed in, on the Games page: Favourites opens the list">
          <div className={styles.actions}>
            <StaticAccount
              text={text}
              overrides={{ session: signedIn, favouritesCatalogue: demoCatalogue }}
            >
              <AccountActions />
            </StaticAccount>
          </div>
        </Specimen>
        <Specimen state="Signed out, outage or accounts off: nothing">
          <div className={styles.actions}>
            <StaticAccount text={text} overrides={{ session: { status: 'guest' } }}>
              <AccountActions />
            </StaticAccount>
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="account gate of Deposit, Banking and Profile">
        <Specimen state="Guest with accounts on (the dialog does not open in the gallery)">
          <StaticAccount text={text} overrides={{ dialogView: 'log-in' }}>
            <AccountGate />
          </StaticAccount>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}
