'use client'

import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Notice } from '@/components/ui/Notice'
import { accountTriggerAttribute } from '@/config/accountAttributes'
import { fillTemplate } from '@/utils/textTemplate'

import type { CredentialsMode } from '../credentialsRules'
import { useAccount, type AccountDialogView } from '../hooks/useAccount'
import { useCredentialsForm } from '../hooks/useCredentialsForm'
import styles from './AccountDialog.module.scss'
import { FavouritesView } from './FavouritesView'

function isRendered(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && element.getClientRects().length > 0
}

/**
 * Focus after the dialog closes: the control that opened it, or, when that
 * control was in a panel that has closed, the first visible account control
 * of the header.
 */
function findReturnTarget(opener: Element | null): HTMLElement | null {
  if (isRendered(opener)) {
    return opener
  }
  return [...document.querySelectorAll(`[${accountTriggerAttribute}]`)].find(isRendered) ?? null
}

function isFormView(view: AccountDialogView | null): view is CredentialsMode {
  return view === 'log-in' || view === 'create-account'
}

/**
 * The account dialog: "Log in" and "Create account" as two views of one
 * dialog, the short "Account created" view after a registration, the
 * favourites list, and the view that says a sign-out is not confirmed, with
 * Retry. One dialog of the provider serves each page.
 */
export function AccountDialog() {
  const {
    text,
    language,
    session,
    dialogView,
    openDialog,
    closeDialog,
    readDialogOpener,
    signIn,
    register,
    signOut,
    signOutState,
  } = useAccount()
  const credentials = useCredentialsForm({
    mode: dialogView === 'create-account' ? 'create-account' : 'log-in',
    onModeChange: openDialog,
    text,
    language,
    active: isFormView(dialogView),
    submit: (mode, request, isWanted) =>
      mode === 'create-account' ? register(request, isWanted) : signIn(request, isWanted),
    onSucceeded: (_account, mode) => {
      if (mode === 'create-account') {
        openDialog('created')
      } else {
        closeDialog()
      }
    },
  })

  const title =
    dialogView === 'created'
      ? text.createdTitle
      : dialogView === 'favourites'
        ? text.favourites
        : dialogView === 'sign-out-unconfirmed'
          ? text.signOutUnconfirmedTitle
          : dialogView === 'create-account'
            ? text.createAccount
            : text.logIn

  return (
    <Dialog
      open={dialogView !== null}
      onClose={closeDialog}
      title={title}
      closeLabel={text.close}
      placement="center"
      closeOnBackdropClick={!isFormView(dialogView)}
      returnFocus={() => findReturnTarget(readDialogOpener())}
      actions={
        isFormView(dialogView) ? (
          credentials.submitButton
        ) : dialogView === 'created' ? (
          <Button variant="primary" onClick={closeDialog} data-autofocus="">
            {text.continue}
          </Button>
        ) : dialogView === 'sign-out-unconfirmed' ? (
          <Button
            variant="primary"
            pending={signOutState === 'pending'}
            onClick={() => void signOut()}
            data-autofocus=""
          >
            {text.retryLogOut}
          </Button>
        ) : null
      }
    >
      {isFormView(dialogView) ? (
        <div className={styles.stack}>
          <p className={styles.body}>{text.intro}</p>
          {credentials.form}
        </div>
      ) : null}
      {dialogView === 'created' && session.status === 'account' ? (
        <CreatedView alias={session.account.alias} />
      ) : null}
      {dialogView === 'favourites' ? <FavouritesView /> : null}
      {dialogView === 'sign-out-unconfirmed' ? (
        <Notice tone="error">{text.signOutUnconfirmed}</Notice>
      ) : null}
    </Dialog>
  )
}

function CreatedView({ alias }: Readonly<{ alias: string }>) {
  const { text } = useAccount()
  return (
    <div className={styles.stack}>
      <Notice tone="info">{fillTemplate(text.signedInAs, { alias })}</Notice>
      <p className={styles.body}>{text.createdBody}</p>
    </div>
  )
}
