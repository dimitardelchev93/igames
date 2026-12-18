import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

import { accountCheckingAttribute } from '@/config/accountAttributes'
import { englishDictionary } from '@/i18n/dictionaries/en'

import {
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  markRewardRead,
  readAccountSession,
  saveFavouriteGame,
  signInAccount,
  signOutAccount,
  type AccountApiResult,
} from '../../api/accountClient'
import type {
  AccountItem,
  AccountResponse,
  FavouritesResponse,
  SessionResponse,
} from '../../api/contract'
import { accountAccepted, neverAnswered, newAccountSummary } from '../../fixtures/accountFixtures'
import { useAccount } from '../../hooks/useAccount'
import { AccountActions } from '../AccountActions'
import { SignInActions } from '../SignInActions'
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
const signedIn: AccountApiResult<SessionResponse> = {
  ok: true,
  data: { accounts: 'on', account: newAccountSummary },
}
const guest: AccountApiResult<SessionResponse> = {
  ok: true,
  data: { accounts: 'on', account: null },
}
const lost = {
  ok: false,
  error: { code: 'network_error', message: 'lost', status: 0 },
} as const satisfies AccountApiResult<never>

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn()
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList)
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
})

beforeEach(() => {
  jest.mocked(readAccountSession).mockResolvedValue(signedIn)
  jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
  jest.mocked(listFavouriteGameIds).mockResolvedValue({ ok: true, data: { gameIds: ['kingdom'] } })
  jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(listNotifications).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(saveFavouriteGame).mockResolvedValue({ ok: true, data: undefined })
})

afterEach(() => {
  jest.useRealTimers()
  document.cookie = 'igames-session-hint=; max-age=0'
  document.documentElement.removeAttribute(accountCheckingAttribute)
})

function AccountProbe() {
  const { session, favourites, items, markListRead, saveFavourite, openDialog } = useAccount()
  return (
    <>
      <p data-testid="session">
        {session.status} {favourites.status} {favourites.gameIds.join(',')}
      </p>
      <p data-testid="unread">
        {session.status === 'account'
          ? `${session.account.unreadRewards} ${items.rewards.filter((item) => !item.read).length}`
          : '-'}
      </p>
      <button type="button" onClick={() => markListRead('rewards')}>
        Open rewards
      </button>
      <button type="button" onClick={() => void saveFavourite('kingdom')}>
        Save Kingdom
      </button>
      <button type="button" onClick={() => openDialog('favourites')}>
        Open favourites
      </button>
    </>
  )
}

function renderAccount(
  children = (
    <>
      <SignInActions />
      <AccountActions />
    </>
  ),
) {
  return render(
    <AccountProvider language="en" text={text}>
      <AccountProbe />
      {children}
    </AccountProvider>,
  )
}

async function waitForSession(state: string | RegExp) {
  await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent(state))
}

function returnToTab() {
  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
}

describe('1. sign-out', () => {
  it('checks the server session when the sign-out answer is lost', async () => {
    jest.mocked(signOutAccount).mockResolvedValue(lost)
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: text.logOut }))

    await waitForSession(/^guest idle\s*$/)
    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(2))
  })

  it('does not let a session answer that arrives during sign-out restore the account', async () => {
    jest.mocked(signOutAccount).mockReturnValue(neverAnswered())
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: text.logOut }))
    returnToTab()
    await act(() => Promise.resolve())

    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(2))
    expect(screen.getByTestId('session')).toHaveTextContent(/^guest idle\s*$/)
  })
})

describe('1. the end of a sign-out whose answer was lost', () => {
  beforeEach(() => {
    jest.mocked(signOutAccount).mockResolvedValue(lost)
  })

  it('confirms the sign-out when the session check finds no session', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(signedIn).mockResolvedValue(guest)
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: text.logOut }))

    expect(await screen.findByText(text.loggedOut)).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the account hidden and offers Retry when the session still lives', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: text.logOut }))

    const dialog = await screen.findByRole('dialog', { name: text.signOutUnconfirmedTitle })
    expect(within(dialog).getByRole('alert')).toHaveTextContent(text.signOutUnconfirmed)
    expect(within(dialog).getByRole('button', { name: text.retryLogOut })).toHaveFocus()
    expect(screen.getByTestId('session')).toHaveTextContent(/^guest idle\s*$/)
    expect(screen.queryByText(text.loggedOut)).not.toBeInTheDocument()

    returnToTab()
    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(3))
    expect(screen.getByTestId('session')).toHaveTextContent(/^guest idle\s*$/)

    jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
    await user.click(within(dialog).getByRole('button', { name: text.retryLogOut }))

    expect(await screen.findByText(text.loggedOut)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers Retry when the session check fails too', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(signedIn).mockResolvedValue(lost)
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: text.logOut }))

    expect(
      await screen.findByRole('dialog', { name: text.signOutUnconfirmedTitle }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('session')).toHaveTextContent(/^guest idle\s*$/)
  })

  it('confirms an unconfirmed sign-out when a later check finds no session', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')
    await user.click(screen.getByRole('button', { name: text.logOut }))
    await screen.findByRole('dialog', { name: text.signOutUnconfirmedTitle })

    jest.mocked(readAccountSession).mockResolvedValue(guest)
    returnToTab()

    expect(await screen.findByText(text.loggedOut)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('confirms Log out again when the first sign-out reached the server', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(signedIn).mockResolvedValue(lost)
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')
    await user.click(screen.getByRole('button', { name: text.logOut }))
    const dialog = await screen.findByRole('dialog', { name: text.signOutUnconfirmedTitle })

    jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
    await user.click(within(dialog).getByRole('button', { name: text.retryLogOut }))

    expect(await screen.findByText(text.loggedOut)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('cancels the private reads of the account at sign-out', async () => {
    let favouritesSignal: AbortSignal | undefined
    jest.mocked(listFavouriteGameIds).mockImplementation((options) => {
      favouritesSignal = options?.signal
      return neverAnswered()
    })
    jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account loading')

    await user.click(screen.getByRole('button', { name: text.logOut }))

    expect(favouritesSignal?.aborted).toBe(true)
  })
})

describe('2. the first session check', () => {
  it('shows an outage with Retry in the sign-in actions, not "accounts off"', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(lost).mockResolvedValue(guest)
    const user = userEvent.setup()
    renderAccount()

    await waitForSession('unavailable')
    expect(screen.getByText(text.unavailableShort)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: text.retry }))

    await waitForSession('guest')
    expect(screen.getByRole('button', { name: text.logIn })).toBeInTheDocument()
  })

  it('takes a server fault as an outage and the off answer as accounts off', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce({
      ok: false,
      error: { code: 'internal_error', message: 'fault', status: 500 },
    })
    const { unmount } = renderAccount()
    await waitForSession('unavailable')
    unmount()

    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'off', account: null } })
    renderAccount()
    await waitForSession('off')
    expect(screen.queryByRole('button', { name: text.retry })).not.toBeInTheDocument()
  })

  it('makes no check of its own after a failure, and one check for close focus events', async () => {
    jest.useFakeTimers()
    jest.mocked(readAccountSession).mockResolvedValue(lost)
    renderAccount()
    await act(() => jest.advanceTimersByTimeAsync(0))
    expect(screen.getByTestId('session')).toHaveTextContent('unavailable')

    await act(() => jest.advanceTimersByTimeAsync(10 * 60_000))
    expect(readAccountSession).toHaveBeenCalledTimes(1)

    returnToTab()
    returnToTab()
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    await act(() => jest.advanceTimersByTimeAsync(0))
    expect(readAccountSession).toHaveBeenCalledTimes(2)
  })

  it('shows accounts off, not an outage, when a later check answers off, and asks no more', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValueOnce(guest)
      .mockResolvedValue({ ok: true, data: { accounts: 'off', account: null } })
    renderAccount()
    await waitForSession('guest')

    returnToTab()
    await waitForSession('off')
    expect(screen.queryByText(text.unavailable)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.retry })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.logIn })).not.toBeInTheDocument()

    returnToTab()
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    expect(readAccountSession).toHaveBeenCalledTimes(2)
  })

  it('runs one check at a time', async () => {
    jest.mocked(readAccountSession).mockReturnValue(neverAnswered())
    const user = userEvent.setup()
    jest.mocked(readAccountSession).mockResolvedValueOnce(lost)
    renderAccount()
    await waitForSession('unavailable')

    await user.click(screen.getByRole('button', { name: text.retry }))
    await user.click(screen.getByRole('button', { name: text.retry }))

    expect(readAccountSession).toHaveBeenCalledTimes(2)
  })
})

describe('2. the first session check, before the fix', () => {
  it('checks again on focus after a failed first check', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(lost).mockResolvedValue(guest)
    renderAccount()
    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(1))
    await act(() => Promise.resolve())

    returnToTab()

    await waitForSession('guest')
  })

  it('checks again when the browser is online again', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(lost).mockResolvedValue(guest)
    renderAccount()
    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(1))
    await act(() => Promise.resolve())

    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    await waitForSession('guest')
  })

  it('ends a first check that never answers, so the page does not stay in checking', async () => {
    jest.useFakeTimers()
    document.cookie = 'igames-session-hint=1'
    document.documentElement.setAttribute(accountCheckingAttribute, '')
    jest.mocked(readAccountSession).mockReturnValue(neverAnswered())
    renderAccount()
    expect(screen.getByTestId('session')).toHaveTextContent('checking')

    await act(() => jest.advanceTimersByTimeAsync(60_000))

    expect(screen.getByTestId('session')).not.toHaveTextContent('checking')
    expect(document.documentElement).not.toHaveAttribute(accountCheckingAttribute)
  })
})

describe('3. private reads', () => {
  it('shows the favourites while the rewards read never answers', async () => {
    jest.mocked(listRewards).mockReturnValue(neverAnswered())
    renderAccount()

    await waitForSession('account ready kingdom')
    expect(listRewards).toHaveBeenCalledTimes(1)
  })

  it('ends a favourites read that never answers as failed', async () => {
    jest.useFakeTimers()
    jest.mocked(listFavouriteGameIds).mockReturnValue(neverAnswered())
    renderAccount()
    await act(() => jest.advanceTimersByTimeAsync(0))
    expect(screen.getByTestId('session')).toHaveTextContent('account loading')

    await act(() => jest.advanceTimersByTimeAsync(60_000))

    expect(screen.getByTestId('session')).toHaveTextContent('account failed')
  })
})

describe('3. a confirmed loss of the session', () => {
  it('clears the private data when one private read answers unauthenticated', async () => {
    jest.mocked(listNotifications).mockResolvedValue({
      ok: false,
      error: { code: 'unauthenticated', message: 'no session', status: 401 },
    })
    renderAccount()

    await waitForSession(/^guest idle\s*$/)
    expect(listNotifications).toHaveBeenCalledTimes(1)
  })
})

describe('a favourite change whose answer was lost', () => {
  beforeEach(() => {
    jest.mocked(saveFavouriteGame).mockResolvedValue(lost)
  })

  function SaveResult() {
    const { saveFavourite } = useAccount()
    const [result, setResult] = useState('none')
    return (
      <button
        type="button"
        onClick={() => void saveFavourite('zeta').then((change) => setResult(change.kind))}
      >
        Save Zeta: {result}
      </button>
    )
  }

  it('shows the save as done when the list of the server holds the game', async () => {
    jest
      .mocked(listFavouriteGameIds)
      .mockResolvedValueOnce({ ok: true, data: { gameIds: ['kingdom'] } })
      .mockResolvedValue({ ok: true, data: { gameIds: ['zeta', 'kingdom'] } })
    const user = userEvent.setup()
    renderAccount(<SaveResult />)
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: /Save Zeta/ }))

    expect(await screen.findByRole('button', { name: 'Save Zeta: done' })).toBeInTheDocument()
    await waitForSession('account ready zeta,kingdom')
  })

  it('shows the save as failed when the list of the server does not hold the game', async () => {
    const user = userEvent.setup()
    renderAccount(<SaveResult />)
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: /Save Zeta/ }))

    expect(await screen.findByRole('button', { name: 'Save Zeta: failed' })).toBeInTheDocument()
    expect(screen.getByTestId('session')).toHaveTextContent('account ready kingdom')
  })

  it('keeps one copy of a game that is saved two times', async () => {
    jest.mocked(saveFavouriteGame).mockResolvedValue({ ok: true, data: undefined })
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account ready kingdom')

    await user.click(screen.getByRole('button', { name: 'Save Kingdom' }))
    await user.click(screen.getByRole('button', { name: 'Save Kingdom' }))

    await waitFor(() => expect(saveFavouriteGame).toHaveBeenCalledTimes(2))
    expect(screen.getByTestId('session')).toHaveTextContent(/^account ready kingdom\s*$/)
  })
})

describe('4. a failed favourites read', () => {
  it('offers Retry, keeps a save that the server confirmed, and keeps focus in the dialog', async () => {
    jest
      .mocked(listFavouriteGameIds)
      .mockResolvedValueOnce(lost)
      .mockResolvedValue({ ok: true, data: { gameIds: ['kingdom', 'zeta'] } })
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account failed')
    await user.click(screen.getByRole('button', { name: 'Save Kingdom' }))
    await waitForSession('account failed kingdom')

    await user.click(screen.getByRole('button', { name: 'Open favourites' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: text.retry }))

    await waitForSession('account ready kingdom,zeta')
    expect(listFavouriteGameIds).toHaveBeenCalledTimes(2)
    await waitFor(() =>
      expect(within(dialog).getByRole('heading', { name: text.favourites })).toHaveFocus(),
    )
  })
})

describe('6. unread counts', () => {
  const twoUnread: readonly AccountItem[] = [
    { id: 'welcome-free-spins', read: false },
    { id: 'level-up-bonus', read: false },
  ]

  beforeEach(() => {
    jest.mocked(readAccountSession).mockResolvedValue({
      ok: true,
      data: { accounts: 'on', account: { ...newAccountSummary, unreadRewards: 2 } },
    })
    jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: twoUnread } })
  })

  it('counts an item again as unread when its read mark fails', async () => {
    jest
      .mocked(markRewardRead)
      .mockResolvedValueOnce({ ok: true, data: undefined })
      .mockResolvedValueOnce(lost)
    const user = userEvent.setup()
    renderAccount()
    await waitFor(() => expect(screen.getByTestId('unread')).toHaveTextContent('2 2'))

    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    await waitFor(() => expect(markRewardRead).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByTestId('unread')).toHaveTextContent('1 1'))
  })

  it('shows the guest when a read mark answers unauthenticated', async () => {
    jest
      .mocked(markRewardRead)
      .mockResolvedValueOnce({ ok: true, data: undefined })
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'unauthenticated', message: 'no session', status: 401 },
      })
    const user = userEvent.setup()
    renderAccount()
    await waitFor(() => expect(screen.getByTestId('unread')).toHaveTextContent('2 2'))

    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    await waitForSession(/^guest idle\s*$/)
    expect(screen.getByTestId('unread')).toHaveTextContent('-')
    expect(markRewardRead).toHaveBeenCalledTimes(2)
  })

  it('keeps the whole count when each read mark fails', async () => {
    jest.mocked(markRewardRead).mockResolvedValue(lost)
    const user = userEvent.setup()
    renderAccount()
    await waitFor(() => expect(screen.getByTestId('unread')).toHaveTextContent('2 2'))

    await user.click(screen.getByRole('button', { name: 'Open rewards' }))

    await waitFor(() => expect(markRewardRead).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByTestId('unread')).toHaveTextContent('2 2'))
  })
})

/** A request whose answer the test gives later. */
function deferred<Value>() {
  let answer: (value: Value) => void = () => undefined
  const promise = new Promise<Value>((resolve) => {
    answer = resolve
  })
  return { promise, answer }
}

const otherAccount = { ...newAccountSummary, alias: 'other-b', initials: 'OB' }
const signedInAsOther: AccountApiResult<SessionResponse> = {
  ok: true,
  data: { accounts: 'on', account: otherAccount },
}

function AliasProbe() {
  const { session } = useAccount()
  return <p data-testid="alias">{session.status === 'account' ? session.account.alias : '-'}</p>
}

async function logInFromActions(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: text.logIn }))
  const dialog = screen.getByRole('dialog')
  await user.type(within(dialog).getByLabelText(text.alias), 'mika-k')
  await user.type(within(dialog).getByLabelText(text.password), 'synthetic-pass-1')
  await user.click(within(dialog).getByRole('button', { name: text.logIn }))
  return dialog
}

describe('9. a change from account A to account B', () => {
  it('checks the session when a sign-in answer for A arrives after B is shown', async () => {
    jest.mocked(readAccountSession).mockResolvedValueOnce(guest).mockResolvedValue(signedInAsOther)
    const signIn = deferred<AccountApiResult<AccountResponse>>()
    jest.mocked(signInAccount).mockReturnValue(signIn.promise)
    const user = userEvent.setup()
    renderAccount(
      <>
        <SignInActions />
        <AccountActions />
        <AliasProbe />
      </>,
    )
    await waitForSession('guest')
    await logInFromActions(user)

    returnToTab()
    await waitFor(() => expect(screen.getByTestId('alias')).toHaveTextContent('other-b'))
    await act(() => Promise.resolve(signIn.answer(accountAccepted())))

    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(3))
    expect(screen.getByTestId('alias')).toHaveTextContent('other-b')
  })

  it('keeps a save of A that ends after B is shown away from B', async () => {
    const save = deferred<AccountApiResult<undefined>>()
    jest.mocked(saveFavouriteGame).mockReturnValue(save.promise)
    jest
      .mocked(listFavouriteGameIds)
      .mockResolvedValueOnce({ ok: true, data: { gameIds: [] } })
      .mockResolvedValue({ ok: true, data: { gameIds: ['zeta'] } })
    const user = userEvent.setup()
    renderAccount(<AliasProbe />)
    await waitForSession(/^account ready\s*$/)
    await user.click(screen.getByRole('button', { name: 'Save Kingdom' }))

    jest.mocked(readAccountSession).mockResolvedValue(signedInAsOther)
    returnToTab()
    await waitFor(() => expect(screen.getByTestId('alias')).toHaveTextContent('other-b'))
    await waitForSession('account ready zeta')
    await act(() => Promise.resolve(save.answer({ ok: true, data: undefined })))

    expect(screen.getByTestId('session')).toHaveTextContent(/^account ready zeta\s*$/)
  })

  it('keeps a list read of A that ends after B is shown away from B', async () => {
    const readOfA = deferred<AccountApiResult<FavouritesResponse>>()
    jest
      .mocked(listFavouriteGameIds)
      .mockReturnValueOnce(readOfA.promise)
      .mockResolvedValue({ ok: true, data: { gameIds: ['zeta'] } })
    renderAccount(<AliasProbe />)
    await waitForSession('account loading')

    jest.mocked(readAccountSession).mockResolvedValue(signedInAsOther)
    returnToTab()
    await waitForSession('account ready zeta')
    await act(() => Promise.resolve(readOfA.answer({ ok: true, data: { gameIds: ['kingdom'] } })))

    expect(screen.getByTestId('session')).toHaveTextContent(/^account ready zeta\s*$/)
    expect(screen.getByTestId('alias')).toHaveTextContent('other-b')
  })
})

describe('10. a sign-in that never answers', () => {
  it('can be cancelled with Close, and the form is ready again when it opens', async () => {
    jest.mocked(readAccountSession).mockResolvedValue(guest)
    jest.mocked(signInAccount).mockReturnValue(neverAnswered())
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')
    const dialog = await logInFromActions(user)
    expect(within(dialog).getByRole('button', { name: text.logIn })).toHaveAttribute(
      'aria-busy',
      'true',
    )

    await user.click(within(dialog).getByRole('button', { name: text.close }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: text.logIn }))

    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: text.logIn }),
    ).not.toHaveAttribute('aria-busy')
  })

  it('shows no account from an answer after the cancel without a session check', async () => {
    jest.mocked(readAccountSession).mockResolvedValue(guest)
    const signIn = deferred<AccountApiResult<AccountResponse>>()
    jest.mocked(signInAccount).mockReturnValue(signIn.promise)
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')
    const dialog = await logInFromActions(user)
    await user.click(within(dialog).getByRole('button', { name: text.close }))

    await act(() => Promise.resolve(signIn.answer(accountAccepted())))

    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(2))
    expect(screen.getByTestId('session')).toHaveTextContent(/^guest idle\s*$/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

function pageTransition(type: 'pagehide' | 'pageshow') {
  const event = new Event(type)
  Object.defineProperty(event, 'persisted', { value: true })
  act(() => {
    window.dispatchEvent(event)
  })
}

describe('8. a return with Back or Forward from the back-forward cache', () => {
  it('hides the account values before the page leaves and checks the session on return', async () => {
    renderAccount()
    await waitForSession('account ready kingdom')

    pageTransition('pagehide')
    expect(document.documentElement).toHaveAttribute(accountCheckingAttribute, '')

    jest.mocked(readAccountSession).mockResolvedValue(guest)
    pageTransition('pageshow')

    await waitForSession(/^guest idle\s*$/)
    expect(document.documentElement).not.toHaveAttribute(accountCheckingAttribute)
  })

  it('shows the account again after the check on return finds its session', async () => {
    renderAccount()
    await waitForSession('account ready kingdom')

    pageTransition('pagehide')
    pageTransition('pageshow')

    await waitFor(() => expect(readAccountSession).toHaveBeenCalledTimes(2))
    await waitFor(() =>
      expect(document.documentElement).not.toHaveAttribute(accountCheckingAttribute),
    )
    expect(screen.getByTestId('session')).toHaveTextContent('account ready kingdom')
  })
})
