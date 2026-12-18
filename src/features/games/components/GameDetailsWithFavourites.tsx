'use client'

import { useEffect, useRef, useState } from 'react'

import { favouritesFragment } from '@/features/account/components/AccountActions'
import {
  SaveFavouriteControl,
  type SaveFavouriteState,
} from '@/features/account/components/SaveFavouriteControl'
import { SignInToSave } from '@/features/account/components/SignInToSave'
import type { CredentialsMode } from '@/features/account/credentialsRules'
import {
  useAccount,
  type AccountSessionState,
  type FavouriteGame,
} from '@/features/account/hooks/useAccount'
import { useCredentialsForm } from '@/features/account/hooks/useCredentialsForm'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import type { Catalogue, GameId } from '@/features/games/types/catalogue'
import { getPictureSrcSet, pickPictureVariant } from '@/features/games/utils/pictureSources'
import { fillTemplate } from '@/utils/textTemplate'

import { GameDetailsDialog } from './GameDetailsDialog'

/**
 * The save of the open game. It belongs to the details dialog of that game:
 * it ends when the dialog closes or shows another game, and it lives only in
 * memory. `signing-in` is the waiting save of a guest; `submitting` marks
 * the sign-in or registration of this dialog, so its own session change does
 * not end it. `run` names one request, so a late answer of an ended run
 * changes nothing.
 */
type GameSave = Readonly<{
  gameId: GameId
  phase: 'signing-in' | 'saving' | 'saved' | 'failed'
  submitting?: boolean
  run?: number
}>

/** Whether a change of the session ends the save: another account, or no account. */
function endsSave(save: GameSave, status: AccountSessionState['status']): boolean {
  if (save.phase === 'signing-in') {
    return status === 'account' ? !save.submitting : status !== 'guest'
  }
  return status !== 'account'
}

function describeFavouriteGame(catalogue: Catalogue, gameId: string): FavouriteGame | null {
  const game = catalogue.games.find(({ id }) => id === gameId)
  if (!game) {
    return null
  }
  const picture = catalogue.pictures[game.pictureId]
  const smallest = picture ? pickPictureVariant(picture, 0) : null
  return {
    id: game.id,
    name: game.name,
    supplierName: catalogue.suppliers.find(({ id }) => id === game.supplierId)?.name ?? '',
    picture:
      picture && smallest
        ? {
            src: smallest.src,
            srcSet: getPictureSrcSet(picture),
            sizes: `${smallest.width}px`,
            width: picture.width,
            height: picture.height,
          }
        : null,
  }
}

/**
 * The game details of the Games page with the save action of the accounts:
 * - a guest who saves sees "Sign in to save" in the same dialog; after a
 *   sign-in or a registration there, the game is saved one time and the
 *   details come back with the result;
 * - Back, Escape and a change of form keep the dialog; Back and Escape
 *   discard the waiting save, and a close discards it too;
 * - an account saves at once, sees "Saved to favourites" only after the
 *   server confirmed it, and can retry a failed save.
 * The page composition joins the games and the account features here.
 */
export function GameDetailsWithFavourites() {
  const { catalogue, openGame, openGameDetails } = useCatalogue()
  const account = useAccount()
  const { session, favourites, text, language, setFavouritesCatalogue, openDialog } = account
  const [save, setSave] = useState<GameSave | null>(null)
  const [mode, setMode] = useState<CredentialsMode>('log-in')
  const openGameId = openGame?.id ?? null
  const [seen, setSeen] = useState({ gameId: openGameId, status: session.status })
  const runCountRef = useRef(0)
  const latestRef = useRef({ catalogue, openGameDetails })

  if (seen.gameId !== openGameId || seen.status !== session.status) {
    setSeen({ gameId: openGameId, status: session.status })
    if (save !== null && (save.gameId !== openGameId || endsSave(save, session.status))) {
      setSave(null)
    }
  }

  useEffect(() => {
    latestRef.current = { catalogue, openGameDetails }
  }, [catalogue, openGameDetails])

  useEffect(() => {
    setFavouritesCatalogue({
      describeGame: (gameId) => describeFavouriteGame(latestRef.current.catalogue, gameId),
      openGame: (gameId) => latestRef.current.openGameDetails(gameId),
    })
    return () => setFavouritesCatalogue(null)
  }, [setFavouritesCatalogue])

  useEffect(() => {
    if (window.location.hash !== `#${favouritesFragment}`) {
      return
    }
    if (session.status === 'unknown' || session.status === 'checking') {
      return
    }
    const { pathname, search } = window.location
    window.history.replaceState(window.history.state, '', `${pathname}${search}`)
    if (session.status === 'account') {
      openDialog('favourites')
    }
  }, [session.status, openDialog])

  const activeSave = save !== null && save.gameId === openGameId ? save : null
  const signingIn = activeSave?.phase === 'signing-in' && openGame !== null

  const runSave = async (gameId: GameId) => {
    runCountRef.current += 1
    const run = runCountRef.current
    setSave({ gameId, phase: 'saving', run })
    const result = await account.saveFavourite(gameId)
    setSave((current) => {
      if (current?.run !== run) {
        return current
      }
      if (result.kind === 'stale') {
        return null
      }
      return { gameId, phase: result.kind === 'done' ? 'saved' : 'failed', run }
    })
  }

  const discardWaitingSave = () => setSave(null)

  const markSubmitting = (submitting: boolean) =>
    setSave((current) => (current?.phase === 'signing-in' ? { ...current, submitting } : current))

  const credentials = useCredentialsForm({
    mode,
    onModeChange: setMode,
    text,
    language,
    active: signingIn,
    submit: async (formMode, request, isWanted) => {
      markSubmitting(true)
      const result = await (formMode === 'create-account'
        ? account.register(request, isWanted)
        : account.signIn(request, isWanted))
      if (!result.ok) {
        markSubmitting(false)
      }
      return result
    },
    onSucceeded: () => {
      if (activeSave?.phase === 'signing-in') {
        void runSave(activeSave.gameId)
      }
    },
  })

  /**
   * The list decides "saved": a confirmed save is in it at once, and a
   * removal in another tab takes the game out when this tab reads the list
   * again, so the details then offer Save again.
   */
  const isFavourite = openGameId !== null && favourites.gameIds.includes(openGameId)
  const saveState: SaveFavouriteState | null =
    session.status === 'unknown' || session.status === 'off' || session.status === 'unavailable'
      ? null
      : session.status === 'checking' ||
          (session.status === 'account' && favourites.status === 'loading')
        ? 'checking'
        : activeSave?.phase === 'saving'
          ? 'saving'
          : session.status === 'account' && isFavourite
            ? 'saved'
            : activeSave?.phase === 'failed'
              ? 'failed'
              : 'ready'

  const startSave = () => {
    if (openGameId === null || activeSave?.phase === 'saving') {
      return
    }
    if (session.status === 'guest') {
      setMode('log-in')
      setSave({ gameId: openGameId, phase: 'signing-in' })
    } else if (session.status === 'account') {
      void runSave(openGameId)
    }
  }

  return (
    <GameDetailsDialog
      saveAction={
        saveState === null ? undefined : (
          <SaveFavouriteControl state={saveState} text={text} onSave={startSave} />
        )
      }
      view={
        signingIn
          ? {
              title: fillTemplate(text.signInToSave, { game: openGame.name }),
              body: (
                <SignInToSave
                  gameName={openGame.name}
                  text={text}
                  onBack={discardWaitingSave}
                  form={credentials.form}
                />
              ),
              actions: credentials.submitButton,
              onBack: discardWaitingSave,
            }
          : null
      }
    />
  )
}
