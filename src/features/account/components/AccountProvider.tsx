'use client'

import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { accountCheckingAttribute } from '@/config/accountAttributes'
import type { Language } from '@/i18n/languages'

import {
  hasAccountSessionHint,
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  markNotificationRead,
  markRewardRead,
  readAccountSession,
  registerAccount,
  removeFavouriteGame,
  saveFavouriteGame,
  signInAccount,
  signOutAccount,
  type AccountApiResult,
} from '../api/accountClient'
import type {
  AccountItem,
  AccountResponse,
  AccountSummary,
  CredentialsRequest,
  SessionResponse,
} from '../api/contract'
import {
  PRIVATE_READ_TIME_LIMIT_MS,
  PRIVATE_WRITE_TIME_LIMIT_MS,
  requestWithinTimeLimit,
  SESSION_CHECK_TIME_LIMIT_MS,
} from '../api/requestTimeLimits'
import type { AccountText } from '../credentialsRules'
import {
  AccountContext,
  type AccountContextValue,
  type AccountDialogView,
  type AccountItemListName,
  type AccountItems,
  type AccountItemsStatus,
  type AccountSessionState,
  type FavouriteChangeResult,
  type FavouritesCatalogue,
  type FavouritesState,
  type SignOutState,
} from '../hooks/useAccount'
import { AccountDialog } from './AccountDialog'
import styles from './AccountProvider.module.scss'

type AccountProviderProps = Readonly<{
  language: Language
  text: AccountText
  children: ReactNode
}>

const NO_FAVOURITES: FavouritesState = Object.freeze({ status: 'idle', gameIds: [] })
const NO_ITEMS: AccountItems = Object.freeze({ rewards: [], notifications: [] })
const NO_ITEMS_STATUS: AccountItemsStatus = Object.freeze({
  rewards: 'idle',
  notifications: 'idle',
})

/** The channel that tells the other tabs of this site that the session changed. */
const SESSION_CHANNEL_NAME = 'igames-account-session'

/**
 * The two messages between the tabs of the site. Neither carries data: no
 * game, list or account name. A tab that receives one asks the server.
 */
const SESSION_CHANGED_MESSAGE = 'session-changed'
const FAVOURITES_CHANGED_MESSAGE = 'favourites-changed'

/** A focus check runs at most this often, so tab switches do not flood the server. */
const FOCUS_CHECK_INTERVAL_MS = 2_000

const listReaders = { rewards: listRewards, notifications: listNotifications } as const
const readMarkers = { rewards: markRewardRead, notifications: markNotificationRead } as const
const unreadCountNames = { rewards: 'unreadRewards', notifications: 'unreadNotifications' } as const

function openSessionChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(SESSION_CHANNEL_NAME)
}

function subscribeToNothing(): () => void {
  return () => undefined
}

function readSessionHint(): boolean {
  return hasAccountSessionHint(document.cookie)
}

/** The prerendered HTML has no cookie, so the server never sees a hint. */
function readNoSessionHint(): boolean {
  return false
}

/** True when no answer arrived: the request was lost or ran past its limit. */
function isLostAnswer(result: AccountApiResult<unknown>): boolean {
  return !result.ok && result.error.status === 0
}

function isUnauthenticated(result: AccountApiResult<unknown>): boolean {
  return !result.ok && result.error.code === 'unauthenticated'
}

type FavouriteChange = 'save' | 'remove'

/** A change of the favourites that the server confirmed, with its place in time. */
type ConfirmedChange = Readonly<{ change: FavouriteChange; order: number }>

/**
 * The favourites of a list answer with the changes that the server
 * confirmed while the list request ran: the answer may be older than them.
 */
function withConfirmedChanges(
  gameIds: readonly string[],
  changes: ReadonlyMap<string, FavouriteChange>,
): readonly string[] {
  const saved = [...changes].filter(([, change]) => change === 'save').map(([gameId]) => gameId)
  return [...saved, ...gameIds.filter((gameId) => !changes.has(gameId))]
}

/** The confirmed changes that came after the list request with this start order. */
function changesAfter(
  changes: ReadonlyMap<string, ConfirmedChange>,
  startOrder: number,
): Map<string, ConfirmedChange> {
  return new Map([...changes].filter(([, confirmed]) => confirmed.order > startOrder))
}

function withoutUnread(items: readonly AccountItem[]): readonly AccountItem[] {
  return items.map((item) => (item.read ? item : { ...item, read: true }))
}

function withUnread(
  items: readonly AccountItem[],
  ids: ReadonlySet<string>,
): readonly AccountItem[] {
  return items.map((item) => (ids.has(item.id) ? { ...item, read: false } : item))
}

/**
 * Holds the account state of the page and talks to the account API. Each
 * change of the session (sign-in, registration, sign-out, expiry, another
 * account in another tab) starts a new generation: an answer of an older
 * generation changes nothing, so an old answer that arrives after a sign-out
 * cannot show private data again. Each request has a time limit. Private
 * data lives only in this state, never in Web Storage.
 */
export function AccountProvider({ language, text, children }: AccountProviderProps) {
  const [session, setSession] = useState<AccountSessionState>({ status: 'unknown' })
  const [firstCheckEnded, setFirstCheckEnded] = useState(false)
  const hasSessionHint = useSyncExternalStore(
    subscribeToNothing,
    readSessionHint,
    readNoSessionHint,
  )
  const [favourites, setFavourites] = useState<FavouritesState>(NO_FAVOURITES)
  const [items, setItems] = useState<AccountItems>(NO_ITEMS)
  const [itemsStatus, setItemsStatus] = useState<AccountItemsStatus>(NO_ITEMS_STATUS)
  const [signOutState, setSignOutState] = useState<SignOutState>('idle')
  const [dialogView, setDialogView] = useState<AccountDialogView | null>(null)
  const [favouritesCatalogue, setFavouritesCatalogue] = useState<FavouritesCatalogue | null>(null)
  const sessionRef = useRef(session)
  const itemsRef = useRef(items)
  const generationRef = useRef(0)
  const requestsRef = useRef<AbortController | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const dialogViewRef = useRef(dialogView)
  const dialogOpenerRef = useRef<Element | null>(null)
  const confirmedChangesRef = useRef(new Map<string, ConfirmedChange>())
  const changeOrderRef = useRef(0)
  const signOutRef = useRef<SignOutState>('idle')
  const checkRef = useRef<Readonly<{ generation: number; again: boolean }> | null>(null)
  const markingRef = useRef(new Set<string>())
  const favouritesReadRef = useRef(0)
  const favouritesStaleRef = useRef(false)
  const readStaleFavouritesRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    sessionRef.current = session
    itemsRef.current = items
    dialogViewRef.current = dialogView
  }, [session, items, dialogView])

  const openDialog = useCallback((view: AccountDialogView) => {
    if (dialogViewRef.current === null) {
      dialogOpenerRef.current = document.activeElement
    }
    dialogViewRef.current = view
    setDialogView(view)
    if (view === 'favourites') {
      readStaleFavouritesRef.current()
    }
  }, [])

  const closeDialog = useCallback(() => {
    dialogViewRef.current = null
    setDialogView(null)
  }, [])

  const changeSignOutState = useCallback((state: SignOutState) => {
    signOutRef.current = state
    setSignOutState(state)
  }, [])

  const startGeneration = useCallback((): AbortSignal => {
    generationRef.current += 1
    requestsRef.current?.abort()
    requestsRef.current = new AbortController()
    confirmedChangesRef.current = new Map()
    markingRef.current = new Set()
    favouritesStaleRef.current = false
    return requestsRef.current.signal
  }, [])

  const showSignedOut = useCallback(
    (status: 'unknown' | 'off' | 'unavailable' | 'guest') => {
      startGeneration()
      sessionRef.current = { status }
      setSession({ status })
      setFavourites(NO_FAVOURITES)
      setItems(NO_ITEMS)
      setItemsStatus(NO_ITEMS_STATUS)
    },
    [startGeneration],
  )

  /** The current account requests, or null when no account is shown. */
  const readAccountRequests = useCallback(() => {
    const signal = requestsRef.current?.signal
    return sessionRef.current.status === 'account' && signal
      ? { generation: generationRef.current, signal }
      : null
  }, [])

  /**
   * Reads the favourites list. Each read has a number, so when reads overlap
   * only the answer of the newest one applies; a change that this tab
   * confirmed after the read started stays applied.
   */
  const loadFavourites = useCallback(async () => {
    const requests = readAccountRequests()
    if (!requests) {
      return
    }
    favouritesStaleRef.current = false
    favouritesReadRef.current += 1
    const read = favouritesReadRef.current
    const startOrder = changeOrderRef.current
    setFavourites((current) => ({ status: 'loading', gameIds: current.gameIds }))
    const result = await requestWithinTimeLimit(
      listFavouriteGameIds,
      PRIVATE_READ_TIME_LIMIT_MS,
      requests.signal,
    )
    if (requests.generation !== generationRef.current || read !== favouritesReadRef.current) {
      return
    }
    if (isUnauthenticated(result)) {
      showSignedOut('guest')
      return
    }
    if (!result.ok) {
      setFavourites((current) => ({ status: 'failed', gameIds: current.gameIds }))
      return
    }
    const newer = changesAfter(confirmedChangesRef.current, startOrder)
    confirmedChangesRef.current = newer
    setFavourites({
      status: 'ready',
      gameIds: withConfirmedChanges(
        result.data.gameIds,
        new Map([...newer].map(([gameId, { change }]) => [gameId, change])),
      ),
    })
  }, [readAccountRequests, showSignedOut])

  const loadItems = useCallback(
    async (list: AccountItemListName) => {
      const requests = readAccountRequests()
      if (!requests) {
        return
      }
      setItemsStatus((current) => ({ ...current, [list]: 'loading' }))
      const result = await requestWithinTimeLimit(
        listReaders[list],
        PRIVATE_READ_TIME_LIMIT_MS,
        requests.signal,
      )
      if (requests.generation !== generationRef.current) {
        return
      }
      if (isUnauthenticated(result)) {
        showSignedOut('guest')
        return
      }
      if (result.ok) {
        setItems((current) => ({ ...current, [list]: result.data.items }))
      }
      setItemsStatus((current) => ({ ...current, [list]: result.ok ? 'ready' : 'failed' }))
    },
    [readAccountRequests, showSignedOut],
  )

  /** Reads the favourites list again when another tab has changed it. */
  const readStaleFavourites = useCallback(() => {
    if (favouritesStaleRef.current && sessionRef.current.status === 'account') {
      void loadFavourites()
    }
  }, [loadFavourites])

  useEffect(() => {
    readStaleFavouritesRef.current = readStaleFavourites
  }, [readStaleFavourites])

  /** Each private list loads on its own, so a slow or failed one holds back no other. */
  const loadPrivateData = useCallback(() => {
    void loadFavourites()
    void loadItems('rewards')
    void loadItems('notifications')
  }, [loadFavourites, loadItems])

  const showAccount = useCallback(
    (account: AccountSummary) => {
      const current = sessionRef.current
      if (current.status === 'account' && current.account.alias === account.alias) {
        sessionRef.current = { status: 'account', account }
        setSession({ status: 'account', account })
        return
      }
      startGeneration()
      sessionRef.current = { status: 'account', account }
      setSession({ status: 'account', account })
      setFavourites({ status: 'loading', gameIds: [] })
      setItems(NO_ITEMS)
      setItemsStatus({ rewards: 'loading', notifications: 'loading' })
      loadPrivateData()
    },
    [loadPrivateData, startGeneration],
  )

  const tellOtherTabs = useCallback(
    (message: typeof SESSION_CHANGED_MESSAGE | typeof FAVOURITES_CHANGED_MESSAGE) => {
      channelRef.current?.postMessage(message)
    },
    [],
  )

  const confirmSignOut = useCallback(() => {
    changeSignOutState('confirmed')
    tellOtherTabs(SESSION_CHANGED_MESSAGE)
    if (dialogViewRef.current === 'sign-out-unconfirmed') {
      closeDialog()
    }
  }, [changeSignOutState, closeDialog, tellOtherTabs])

  /**
   * Applies the answer of a session check. While a sign-out waits for its
   * confirmation, an answer with the account does not show it again: the
   * check can have reached the server before the sign-out.
   */
  const applySessionResponse = useCallback(
    (response: SessionResponse) => {
      const signOut = signOutRef.current
      if (response.accounts === 'off') {
        showSignedOut('off')
        if (signOut === 'unconfirmed') {
          confirmSignOut()
        }
      } else if (response.account) {
        if (signOut !== 'pending' && signOut !== 'unconfirmed') {
          if (signOut === 'confirmed') {
            changeSignOutState('idle')
          }
          showAccount(response.account)
        }
      } else {
        if (sessionRef.current.status !== 'guest') {
          showSignedOut('guest')
        }
        if (signOut === 'unconfirmed') {
          confirmSignOut()
        }
      }
    },
    [changeSignOutState, confirmSignOut, showAccount, showSignedOut],
  )

  const endFirstCheck = useCallback(() => {
    setFirstCheckEnded(true)
    document.documentElement.removeAttribute(accountCheckingAttribute)
  }, [])

  /**
   * Checks the session one time. One check runs at a time for a generation;
   * `again` runs one more check after it, for a message of another tab that
   * came while a check ran. A fault keeps a known guest or account as it is,
   * and turns a state that is not known yet into the outage state.
   */
  const checkSession = useCallback(
    async (again = false) => {
      const running = checkRef.current
      if (running && running.generation === generationRef.current) {
        if (again) {
          checkRef.current = { ...running, again: true }
        }
        return
      }
      let checkAgain = true
      while (checkAgain) {
        const generation = generationRef.current
        checkRef.current = { generation, again: false }
        const result = await requestWithinTimeLimit(readAccountSession, SESSION_CHECK_TIME_LIMIT_MS)
        const ownCheck = checkRef.current?.generation === generation ? checkRef.current : null
        checkAgain = ownCheck?.again ?? false
        if (ownCheck) {
          checkRef.current = null
        }
        endFirstCheck()
        if (generation !== generationRef.current) {
          continue
        }
        if (result.ok) {
          applySessionResponse(result.data)
        } else if (result.error.code === 'accounts_off') {
          showSignedOut('off')
        } else {
          const { status } = sessionRef.current
          if (status === 'unknown' || status === 'unavailable') {
            sessionRef.current = { status: 'unavailable' }
            setSession({ status: 'unavailable' })
          }
        }
      }
    },
    [applySessionResponse, endFirstCheck, showSignedOut],
  )

  /** The first check. It changes state only when its answer arrives, never in the effect. */
  useEffect(() => {
    void Promise.resolve().then(() => checkSession())
  }, [checkSession])

  /**
   * A visitor with the hint cookie sees the checking state until the first
   * check ends, so no guest value shows as the current account.
   */
  const isChecking = hasSessionHint && !firstCheckEnded && session.status === 'unknown'
  const shownSession = useMemo<AccountSessionState>(
    () => (isChecking ? { status: 'checking' } : session),
    [isChecking, session],
  )

  useEffect(() => {
    const channel = openSessionChannel()
    channelRef.current = channel
    let lastFocusCheck = 0
    /**
     * On a return to the tab: a list that another tab changed is read at
     * once, and the session is checked at most every two seconds. With no
     * channel, no tab can tell this one of a change, so the throttled
     * check also reads the favourites list again.
     */
    const checkOnReturn = () => {
      if (document.visibilityState !== 'visible' || sessionRef.current.status === 'off') {
        return
      }
      readStaleFavourites()
      const now = Date.now()
      if (now - lastFocusCheck < FOCUS_CHECK_INTERVAL_MS) {
        return
      }
      lastFocusCheck = now
      void checkSession()
      if (!channel && sessionRef.current.status === 'account') {
        void loadFavourites()
      }
    }
    const checkOnMessage = (event: MessageEvent) => {
      if (event.data !== FAVOURITES_CHANGED_MESSAGE) {
        void checkSession(true)
        return
      }
      if (sessionRef.current.status !== 'account') {
        return
      }
      favouritesStaleRef.current = true
      if (document.visibilityState === 'visible') {
        readStaleFavourites()
      }
    }
    /**
     * A page that goes into the back-forward cache keeps its last view. It
     * hides the account values before it leaves, so a return with Back or
     * Forward shows the checking state until a new check has answered.
     */
    const hideOnLeave = (event: PageTransitionEvent) => {
      if (event.persisted && sessionRef.current.status === 'account') {
        document.documentElement.setAttribute(accountCheckingAttribute, '')
      }
    }
    const checkOnRestore = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void checkSession(true)
      }
    }
    channel?.addEventListener('message', checkOnMessage)
    window.addEventListener('focus', checkOnReturn)
    window.addEventListener('online', checkOnReturn)
    window.addEventListener('pagehide', hideOnLeave)
    window.addEventListener('pageshow', checkOnRestore)
    document.addEventListener('visibilitychange', checkOnReturn)
    return () => {
      channel?.removeEventListener('message', checkOnMessage)
      channel?.close()
      channelRef.current = null
      window.removeEventListener('focus', checkOnReturn)
      window.removeEventListener('online', checkOnReturn)
      window.removeEventListener('pagehide', hideOnLeave)
      window.removeEventListener('pageshow', checkOnRestore)
      document.removeEventListener('visibilitychange', checkOnReturn)
    }
  }, [checkSession, loadFavourites, readStaleFavourites])

  const enter = useCallback(
    async (
      request: (credentials: CredentialsRequest) => Promise<AccountApiResult<AccountResponse>>,
      credentials: CredentialsRequest,
      isWanted: () => boolean = () => true,
    ) => {
      const generation = generationRef.current
      const result = await request(credentials)
      if (!isWanted() || generation !== generationRef.current) {
        if (result.ok) {
          void checkSession(true)
        }
        return result
      }
      if (result.ok) {
        changeSignOutState('idle')
        showAccount(result.data.account)
        tellOtherTabs(SESSION_CHANGED_MESSAGE)
      } else if (result.error.code === 'accounts_off') {
        showSignedOut('off')
      }
      return result
    },
    [changeSignOutState, checkSession, showAccount, showSignedOut, tellOtherTabs],
  )

  /**
   * Hides the private data at once, then asks the server to end the session.
   * When the answer is lost, a session check decides: no session confirms
   * the sign-out; a live session or a failed check leaves it unconfirmed, and
   * the dialog offers Retry.
   */
  const signOut = useCallback(async () => {
    changeSignOutState('pending')
    showSignedOut('guest')
    if (dialogViewRef.current === 'favourites') {
      closeDialog()
    }
    const generation = generationRef.current
    const isStillThisSignOut = () =>
      signOutRef.current === 'pending' && generation === generationRef.current
    const result = await requestWithinTimeLimit(signOutAccount, PRIVATE_WRITE_TIME_LIMIT_MS)
    if (!isStillThisSignOut()) {
      return
    }
    if (result.ok || (!result.ok && result.error.code === 'accounts_off')) {
      confirmSignOut()
      return
    }
    const check = await requestWithinTimeLimit(readAccountSession, SESSION_CHECK_TIME_LIMIT_MS)
    if (!isStillThisSignOut()) {
      return
    }
    if (check.ok && check.data.account === null) {
      confirmSignOut()
      return
    }
    changeSignOutState('unconfirmed')
    openDialog('sign-out-unconfirmed')
  }, [changeSignOutState, closeDialog, confirmSignOut, openDialog, showSignedOut])

  /**
   * Whether the server holds the change, read from the favourites list after
   * a lost answer. Null when that read fails too.
   */
  const readChangeFromServer = useCallback(
    async (gameId: string, change: FavouriteChange, signal: AbortSignal | undefined) => {
      const list = await requestWithinTimeLimit(
        listFavouriteGameIds,
        PRIVATE_READ_TIME_LIMIT_MS,
        signal,
      )
      if (!list.ok) {
        return { list, held: null }
      }
      return { list, held: list.data.gameIds.includes(gameId) === (change === 'save') }
    },
    [],
  )

  /**
   * Saves or removes one game. Both requests are safe to repeat. After a lost
   * answer the result is not known, so the favourites list of the server
   * decides it before the page shows "saved" or "failed".
   */
  const changeFavourite = useCallback(
    async (gameId: string, change: FavouriteChange): Promise<FavouriteChangeResult> => {
      const generation = generationRef.current
      const signal = requestsRef.current?.signal
      const request = change === 'save' ? saveFavouriteGame : removeFavouriteGame
      const result = await requestWithinTimeLimit(
        (options) => request(gameId, options),
        PRIVATE_WRITE_TIME_LIMIT_MS,
        signal,
      )
      if (generation !== generationRef.current) {
        return { kind: 'stale' }
      }
      let confirmed = result.ok
      if (!result.ok && isLostAnswer(result)) {
        const { list, held } = await readChangeFromServer(gameId, change, signal)
        if (generation !== generationRef.current) {
          return { kind: 'stale' }
        }
        if (isUnauthenticated(list)) {
          showSignedOut('guest')
          return { kind: 'stale' }
        }
        confirmed = held === true
      }
      if (!confirmed) {
        if (isUnauthenticated(result)) {
          showSignedOut('guest')
          return { kind: 'stale' }
        }
        return {
          kind: 'failed',
          error: result.ok ? { code: 'unexpected_response', message: '', status: 0 } : result.error,
        }
      }
      changeOrderRef.current += 1
      confirmedChangesRef.current.set(gameId, { change, order: changeOrderRef.current })
      setFavourites((current) => ({
        status: current.status,
        gameIds: withConfirmedChanges(current.gameIds, new Map([[gameId, change]])),
      }))
      tellOtherTabs(FAVOURITES_CHANGED_MESSAGE)
      return { kind: 'done' }
    },
    [readChangeFromServer, showSignedOut, tellOtherTabs],
  )

  /**
   * Marks the unread items of a list as read. The count goes to 0 at once;
   * each mark that the server does not confirm makes its item unread again
   * and adds it back to the count, so the badge stays true to the server.
   */
  const markListRead = useCallback(
    async (list: AccountItemListName) => {
      const requests = readAccountRequests()
      if (!requests) {
        return
      }
      const unread = itemsRef.current[list].filter(
        (item) => !item.read && !markingRef.current.has(`${list}:${item.id}`),
      )
      if (unread.length === 0) {
        return
      }
      const marking = markingRef.current
      unread.forEach((item) => marking.add(`${list}:${item.id}`))
      const countName = unreadCountNames[list]
      const changeCount = (change: (count: number) => number) => {
        const current = sessionRef.current
        if (current.status !== 'account') {
          return
        }
        const account = { ...current.account, [countName]: change(current.account[countName]) }
        sessionRef.current = { status: 'account', account }
        setSession({ status: 'account', account })
      }
      setItems((previous) => ({ ...previous, [list]: withoutUnread(previous[list]) }))
      changeCount(() => 0)

      const results = await Promise.all(
        unread.map((item) =>
          requestWithinTimeLimit(
            (options) => readMarkers[list](item.id, options),
            PRIVATE_WRITE_TIME_LIMIT_MS,
            requests.signal,
          ),
        ),
      )
      unread.forEach((item) => marking.delete(`${list}:${item.id}`))
      if (requests.generation !== generationRef.current) {
        return
      }
      if (results.some(isUnauthenticated)) {
        showSignedOut('guest')
        return
      }
      const failedIds = new Set(
        unread.filter((_, index) => results[index]?.ok !== true).map(({ id }) => id),
      )
      if (failedIds.size === 0) {
        return
      }
      setItems((previous) => ({ ...previous, [list]: withUnread(previous[list], failedIds) }))
      changeCount((count) => count + failedIds.size)
    },
    [readAccountRequests, showSignedOut],
  )

  const value = useMemo<AccountContextValue>(
    () => ({
      language,
      text,
      session: shownSession,
      favourites,
      items,
      itemsStatus,
      signOutState,
      signIn: (credentials, isWanted) => enter(signInAccount, credentials, isWanted),
      register: (credentials, isWanted) => enter(registerAccount, credentials, isWanted),
      signOut,
      saveFavourite: (gameId) => changeFavourite(gameId, 'save'),
      removeFavourite: (gameId) => changeFavourite(gameId, 'remove'),
      markListRead: (list) => void markListRead(list),
      retrySessionCheck: () => void checkSession(),
      retryFavourites: () => void loadFavourites(),
      retryItems: (list) => void loadItems(list),
      dialogView,
      openDialog,
      closeDialog,
      readDialogOpener: () => dialogOpenerRef.current,
      favouritesCatalogue,
      setFavouritesCatalogue,
    }),
    [
      language,
      text,
      shownSession,
      favourites,
      items,
      itemsStatus,
      signOutState,
      enter,
      signOut,
      changeFavourite,
      markListRead,
      checkSession,
      loadFavourites,
      loadItems,
      dialogView,
      openDialog,
      closeDialog,
      favouritesCatalogue,
    ],
  )

  return (
    <AccountContext value={value}>
      {children}
      <p className={styles.announcement} role="status">
        {signOutState === 'confirmed' ? text.loggedOut : ''}
      </p>
      <AccountDialog />
    </AccountContext>
  )
}
