import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { englishDictionary } from '@/i18n/dictionaries/en'

import {
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  readAccountSession,
  saveFavouriteGame,
  signOutAccount,
  type AccountApiResult,
} from '../../api/accountClient'
import type { FavouritesResponse, SessionResponse } from '../../api/contract'
import { newAccountSummary } from '../../fixtures/accountFixtures'
import { useAccount } from '../../hooks/useAccount'
import { AccountProvider } from '../AccountProvider'

jest.mock('../../api/accountClient', () => ({
  ...jest.requireActual<object>('../../api/accountClient'),
  readAccountSession: jest.fn(),
  signInAccount: jest.fn(),
  registerAccount: jest.fn(),
  saveFavouriteGame: jest.fn(),
  removeFavouriteGame: jest.fn(),
  signOutAccount: jest.fn(),
  listFavouriteGameIds: jest.fn(),
  listRewards: jest.fn(),
  listNotifications: jest.fn(),
  markRewardRead: jest.fn(),
  markNotificationRead: jest.fn(),
}))

const text = englishDictionary.account
const CHANNEL_NAME = 'igames-account-session'
const signedIn: AccountApiResult<SessionResponse> = {
  ok: true,
  data: { accounts: 'on', account: newAccountSummary },
}
const guest: AccountApiResult<SessionResponse> = {
  ok: true,
  data: { accounts: 'on', account: null },
}

/**
 * A BroadcastChannel of one page in memory. `fromOtherTab` posts as a
 * second tab would; `posted` keeps what this page sent.
 */
class FakeChannel {
  static open: FakeChannel[] = []
  static posted: unknown[] = []
  private listeners = new Set<(event: MessageEvent) => void>()

  constructor(readonly name: string) {
    FakeChannel.open.push(this)
  }

  static fromOtherTab(data: string) {
    act(() => {
      for (const channel of FakeChannel.open) {
        if (channel.name === CHANNEL_NAME) {
          channel.listeners.forEach((listener) => listener(new MessageEvent('message', { data })))
        }
      }
    })
  }

  postMessage(data: unknown) {
    FakeChannel.posted.push(data)
  }

  addEventListener(_type: 'message', listener: (event: MessageEvent) => void) {
    this.listeners.add(listener)
  }

  removeEventListener(_type: 'message', listener: (event: MessageEvent) => void) {
    this.listeners.delete(listener)
  }

  close() {
    FakeChannel.open = FakeChannel.open.filter((channel) => channel !== this)
  }
}

function deferred<Value>() {
  let answer: (value: Value) => void = () => undefined
  const promise = new Promise<Value>((resolve) => {
    answer = resolve
  })
  return { promise, answer }
}

function favouritesAnswer(gameIds: string[]): AccountApiResult<FavouritesResponse> {
  return { ok: true, data: { gameIds } }
}

let visibility: DocumentVisibilityState = 'visible'
let clock = 1_000_000

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn()
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  })
})

beforeEach(() => {
  visibility = 'visible'
  FakeChannel.open = []
  FakeChannel.posted = []
  Object.defineProperty(window, 'BroadcastChannel', {
    configurable: true,
    writable: true,
    value: FakeChannel,
  })
  jest.spyOn(Date, 'now').mockImplementation(() => clock)
  jest.mocked(readAccountSession).mockResolvedValue(signedIn)
  jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
  jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['kingdom']))
  jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(listNotifications).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(saveFavouriteGame).mockResolvedValue({ ok: true, data: undefined })
})

afterEach(() => {
  Reflect.deleteProperty(window, 'BroadcastChannel')
})

function FavouritesProbe() {
  const { session, favourites, saveFavourite, signOut, openDialog } = useAccount()
  return (
    <>
      <p data-testid="state">
        {session.status} {favourites.status} {favourites.gameIds.join(',')}
      </p>
      <button type="button" onClick={() => void saveFavourite('zeta')}>
        Save Zeta
      </button>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
      <button type="button" onClick={() => openDialog('favourites')}>
        Open favourites
      </button>
    </>
  )
}

function renderTab() {
  return render(
    <AccountProvider language="en" text={text}>
      <FavouritesProbe />
    </AccountProvider>,
  )
}

async function waitForState(state: string | RegExp) {
  await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent(state))
}

/** A focus two seconds after the last one, past the throttle of the session check. */
function focusLater() {
  clock += 2_500
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
}

function changeVisibility(state: DocumentVisibilityState) {
  visibility = state
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

describe('favourites across tabs', () => {
  it('tells the other tabs of a confirmed save with a message that holds no data', async () => {
    const user = userEvent.setup()
    renderTab()
    await waitForState('account ready kingdom')

    await user.click(screen.getByRole('button', { name: 'Save Zeta' }))

    await waitForState('account ready zeta,kingdom')
    expect(FakeChannel.posted).toEqual(['favourites-changed'])
  })

  it('sends nothing for a save that failed', async () => {
    jest.mocked(saveFavouriteGame).mockResolvedValue({
      ok: false,
      error: { code: 'server_busy', message: 'busy', status: 503 },
    })
    const user = userEvent.setup()
    renderTab()
    await waitForState('account ready kingdom')

    await user.click(screen.getByRole('button', { name: 'Save Zeta' }))

    await waitFor(() => expect(saveFavouriteGame).toHaveBeenCalledTimes(1))
    expect(FakeChannel.posted).toEqual([])
  })

  it('reads its own list again at once in a visible tab, with no session check', async () => {
    renderTab()
    await waitForState('account ready kingdom')
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['kingdom', 'zeta']))

    FakeChannel.fromOtherTab('favourites-changed')

    await waitForState('account ready kingdom,zeta')
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(2)
    expect(readAccountSession).toHaveBeenCalledTimes(1)
  })

  it('reads a list that changed while the tab was hidden when the tab shows again, one time', async () => {
    renderTab()
    await waitForState('account ready kingdom')
    changeVisibility('hidden')
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer([]))

    FakeChannel.fromOtherTab('favourites-changed')
    FakeChannel.fromOtherTab('favourites-changed')
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(1)
    changeVisibility('visible')

    await waitForState(/^account ready\s*$/)
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(2)
  })

  it('reads a stale list when Favourites opens', async () => {
    renderTab()
    await waitForState('account ready kingdom')
    visibility = 'hidden'
    FakeChannel.fromOtherTab('favourites-changed')
    visibility = 'visible'
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['zeta']))
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Open favourites' }))

    await waitForState('account ready zeta')
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(2)
  })

  it('makes no favourites request in ten focus changes when no other tab changed the list', async () => {
    renderTab()
    await waitForState('account ready kingdom')

    for (let change = 1; change <= 10; change += 1) {
      focusLater()
      await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(change + 1))
    }

    expect(listFavouriteGameIds).toHaveBeenCalledTimes(1)
  })

  it('reads the list again at a throttled focus when the browser has no BroadcastChannel', async () => {
    Reflect.deleteProperty(window, 'BroadcastChannel')
    renderTab()
    await waitForState('account ready kingdom')
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['kingdom', 'zeta']))

    focusLater()
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    await waitForState('account ready kingdom,zeta')
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(2)
  })

  it('applies only the newest answer when reads overlap', async () => {
    const older = deferred<AccountApiResult<FavouritesResponse>>()
    const newer = deferred<AccountApiResult<FavouritesResponse>>()
    renderTab()
    await waitForState('account ready kingdom')
    jest
      .mocked(listFavouriteGameIds)
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise)

    FakeChannel.fromOtherTab('favourites-changed')
    FakeChannel.fromOtherTab('favourites-changed')
    await act(() => Promise.resolve(newer.answer(favouritesAnswer(['zeta']))))
    await waitForState('account ready zeta')
    await act(() => Promise.resolve(older.answer(favouritesAnswer(['kingdom', 'old']))))

    expect(screen.getByTestId('state')).toHaveTextContent(/^account ready zeta\s*$/)
  })

  it('keeps its own save that the server confirms while a read for another tab is pending', async () => {
    const save = deferred<AccountApiResult<undefined>>()
    const read = deferred<AccountApiResult<FavouritesResponse>>()
    jest.mocked(saveFavouriteGame).mockReturnValue(save.promise)
    const user = userEvent.setup()
    renderTab()
    await waitForState('account ready kingdom')
    await user.click(screen.getByRole('button', { name: 'Save Zeta' }))
    jest.mocked(listFavouriteGameIds).mockReturnValueOnce(read.promise)

    FakeChannel.fromOtherTab('favourites-changed')
    await act(() => Promise.resolve(save.answer({ ok: true, data: undefined })))
    await act(() => Promise.resolve(read.answer(favouritesAnswer(['kingdom', 'other-tab']))))

    await waitForState(/^account ready zeta,kingdom,other-tab\s*$/)
    expect(FakeChannel.posted).toEqual(['favourites-changed'])
  })

  it('changes nothing private after a sign-out', async () => {
    const user = userEvent.setup()
    renderTab()
    await waitForState('account ready kingdom')
    jest.mocked(readAccountSession).mockResolvedValue(guest)
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitForState(/^guest idle\s*$/)
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['kingdom']))

    FakeChannel.fromOtherTab('favourites-changed')
    changeVisibility('visible')

    expect(listFavouriteGameIds).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('state')).toHaveTextContent(/^guest idle\s*$/)
  })

  it('shows only the games of its own account after a switch, when the signal of the other account arrives', async () => {
    const otherAccount = { ...newAccountSummary, alias: 'other-b', initials: 'OB' }
    renderTab()
    await waitForState('account ready kingdom')
    jest.mocked(readAccountSession).mockResolvedValue({
      ok: true,
      data: { accounts: 'on', account: otherAccount },
    })
    jest.mocked(listFavouriteGameIds).mockResolvedValue(favouritesAnswer(['b-game']))
    FakeChannel.fromOtherTab('session-changed')
    await waitForState('account ready b-game')

    FakeChannel.fromOtherTab('favourites-changed')

    await waitFor(() => expect(listFavouriteGameIds).toHaveBeenCalledTimes(3))
    await waitForState(/^account ready b-game\s*$/)
  })
})
