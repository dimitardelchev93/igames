import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { accountCheckingAttribute } from '@/config/accountAttributes'
import { englishDictionary } from '@/i18n/dictionaries/en'

import {
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  readAccountSession,
  registerAccount,
  saveFavouriteGame,
  signInAccount,
  signOutAccount,
  type AccountApiResult,
} from '../../api/accountClient'
import type { FavouritesResponse } from '../../api/contract'
import {
  accountAccepted,
  accountRefused,
  neverAnswered,
  newAccountSummary,
} from '../../fixtures/accountFixtures'
import { useAccount } from '../../hooks/useAccount'
import { AccountActions } from '../AccountActions'
import { SignInActions } from '../SignInActions'
import { AccountGate } from '../AccountGate'
import { AccountProvider } from '../AccountProvider'

jest.mock('../../api/accountClient', () => ({
  ...jest.requireActual<object>('../../api/accountClient'),
  readAccountSession: jest.fn(),
  signInAccount: jest.fn(),
  registerAccount: jest.fn(),
  saveFavouriteGame: jest.fn(),
  signOutAccount: jest.fn(),
  listFavouriteGameIds: jest.fn(),
  listRewards: jest.fn(),
  listNotifications: jest.fn(),
}))

const text = englishDictionary.account
const VALID_PASSWORD = 'synthetic-pass-1'

/**
 * jsdom has no modal dialog and lays nothing out. The stubs open and close
 * the dialog and give each element a box, so the tests see the views; the browser tests cover the modal behaviour.
 */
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
  jest.mocked(readAccountSession).mockResolvedValue({
    ok: true,
    data: { accounts: 'on', account: null },
  })
  jest.mocked(signInAccount).mockResolvedValue(accountAccepted())
  jest.mocked(registerAccount).mockResolvedValue(accountAccepted())
  jest.mocked(signOutAccount).mockResolvedValue({ ok: true, data: undefined })
  jest.mocked(listFavouriteGameIds).mockResolvedValue({ ok: true, data: { gameIds: ['kingdom'] } })
  jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(listNotifications).mockResolvedValue({ ok: true, data: { items: [] } })
})

afterEach(() => {
  document.cookie = 'igames-session-hint=; max-age=0'
  document.documentElement.removeAttribute(accountCheckingAttribute)
})

function SessionStatus() {
  const { session, favourites } = useAccount()
  return (
    <p data-testid="session">
      {session.status} {favourites.gameIds.join(',')}
    </p>
  )
}

function SaveKingdom() {
  const { saveFavourite } = useAccount()
  return (
    <button type="button" onClick={() => void saveFavourite('kingdom')}>
      Save Kingdom
    </button>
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
      <SessionStatus />
      {children}
    </AccountProvider>,
  )
}

async function waitForSession(status: string) {
  await waitFor(() => expect(screen.getByTestId('session')).toHaveTextContent(status))
}

function accountDialog() {
  return screen.getByRole('dialog')
}

async function fillCredentials(alias: string, password: string) {
  const user = userEvent.setup()
  await user.type(within(accountDialog()).getByLabelText(text.alias), alias)
  await user.type(within(accountDialog()).getByLabelText(text.password), password)
  return user
}

describe('the account provider', () => {
  it('shows no account action while accounts are off', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'off', account: null } })
    renderAccount()

    await waitForSession('off')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows Log in and Create account to a guest', async () => {
    renderAccount()

    await waitForSession('guest')
    expect(screen.getByRole('button', { name: text.logIn })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: text.createAccount })).toBeInTheDocument()
  })

  it('shows checking for a visitor with the session hint until the check ends', async () => {
    document.cookie = 'igames-session-hint=1'
    let answer: (result: AccountApiResult<{ accounts: 'on'; account: null }>) => void = () =>
      undefined
    jest.mocked(readAccountSession).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )
    document.documentElement.setAttribute(accountCheckingAttribute, '')
    renderAccount()

    expect(screen.getByTestId('session')).toHaveTextContent('checking')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    await act(() => Promise.resolve(answer({ ok: true, data: { accounts: 'on', account: null } })))

    await waitForSession('guest')
    expect(document.documentElement).not.toHaveAttribute(accountCheckingAttribute)
  })

  it('checks the fields before a request and names each problem', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await user.click(within(accountDialog()).getByRole('button', { name: text.logIn }))

    expect(within(accountDialog()).getByLabelText(text.alias)).toHaveAccessibleDescription(
      expect.stringContaining(text.errors.aliasRequired) as string,
    )
    expect(within(accountDialog()).getByLabelText(text.alias)).toHaveFocus()
    expect(signInAccount).not.toHaveBeenCalled()
  })

  it('signs in, closes the dialog and loads the private data', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('  Mika-K ', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.logIn }))

    await waitForSession('account kingdom')
    expect(signInAccount).toHaveBeenCalledWith({ alias: 'mika-k', password: VALID_PASSWORD })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: text.logOut })).toBeInTheDocument()
  })

  it('shows one message for a wrong alias or password and keeps the dialog', async () => {
    jest.mocked(signInAccount).mockResolvedValue(accountRefused('invalid_credentials', 401))
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.logIn }))

    expect(await within(accountDialog()).findByText(text.errors.invalidCredentials)).toBeVisible()
    expect(screen.getByTestId('session')).toHaveTextContent('guest')
  })

  it('names the minutes to wait after too many tries', async () => {
    jest.mocked(signInAccount).mockResolvedValue(accountRefused('rate_limited', 429, 540))
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.logIn }))

    expect(
      await within(accountDialog()).findByText(
        text.errors.rateLimited.other.replace('{count}', '9'),
      ),
    ).toBeVisible()
  })

  it('sends one request for a double press', async () => {
    jest.mocked(signInAccount).mockReturnValue(neverAnswered())
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    const submit = within(accountDialog()).getByRole('button', { name: text.logIn })
    await user.dblClick(submit)

    expect(signInAccount).toHaveBeenCalledTimes(1)
  })

  it('sends one request when the form is submitted again while it submits', async () => {
    jest.mocked(signInAccount).mockReturnValue(neverAnswered())
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    const { form } = within(accountDialog()).getByRole<HTMLButtonElement>('button', {
      name: text.logIn,
    })
    act(() => {
      form?.requestSubmit()
      form?.requestSubmit()
    })

    expect(signInAccount).toHaveBeenCalledTimes(1)
  })

  it('keeps the typed values when the visitor changes to Create account', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.createAccount }))

    expect(accountDialog()).toHaveAccessibleName(text.createAccount)
    expect(within(accountDialog()).getByLabelText(text.alias)).toHaveValue('mika-k')
    expect(within(accountDialog()).getByText(text.haveAccount)).toBeInTheDocument()
  })

  it('clears the alias and the password when the dialog closes after a failed sign-in', async () => {
    jest.mocked(signInAccount).mockResolvedValue(accountRefused('invalid_credentials', 401))
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')
    await user.click(screen.getByRole('button', { name: text.logIn }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.logIn }))
    expect(await within(accountDialog()).findByText(text.errors.invalidCredentials)).toBeVisible()

    await user.click(within(accountDialog()).getByRole('button', { name: text.close }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: text.logIn }))

    expect(within(accountDialog()).getByLabelText(text.alias)).toHaveValue('')
    expect(within(accountDialog()).getByLabelText(text.password)).toHaveValue('')
    expect(
      within(accountDialog()).queryByText(text.errors.invalidCredentials),
    ).not.toBeInTheDocument()
  })

  it('opens Create account with empty fields after a registration and a sign-out', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')
    await user.click(screen.getByRole('button', { name: text.createAccount }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.createAccount }))
    await user.click(await within(accountDialog()).findByRole('button', { name: text.continue }))
    await waitForSession('account')

    await user.click(screen.getByRole('button', { name: text.logOut }))
    await waitForSession('guest')
    await user.click(screen.getByRole('button', { name: text.createAccount }))

    expect(within(accountDialog()).getByLabelText(text.alias)).toHaveValue('')
    expect(within(accountDialog()).getByLabelText(text.password)).toHaveValue('')
  })

  it('shows Account created with the alias after a registration', async () => {
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('guest')

    await user.click(screen.getByRole('button', { name: text.createAccount }))
    await fillCredentials('mika-k', VALID_PASSWORD)
    await user.click(within(accountDialog()).getByRole('button', { name: text.createAccount }))

    expect(await screen.findByRole('dialog', { name: text.createdTitle })).toBeInTheDocument()
    expect(
      within(accountDialog()).getByText(
        text.signedInAs.replace('{alias}', newAccountSummary.alias),
      ),
    ).toBeInTheDocument()
    await user.click(within(accountDialog()).getByRole('button', { name: text.continue }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a guest at once on sign-out and ignores an older answer that arrives later', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'on', account: newAccountSummary } })
    let lateFavourites: (result: AccountApiResult<FavouritesResponse>) => void = () => undefined
    jest.mocked(listFavouriteGameIds).mockReturnValue(
      new Promise((resolve) => {
        lateFavourites = resolve
      }),
    )
    const user = userEvent.setup()
    renderAccount()
    await waitForSession('account')

    await user.click(screen.getByRole('button', { name: text.logOut }))
    await waitForSession('guest')
    await act(() => Promise.resolve(lateFavourites({ ok: true, data: { gameIds: ['kingdom'] } })))

    expect(screen.getByTestId('session')).toHaveTextContent(/^guest\s*$/)
    expect(signOutAccount).toHaveBeenCalledTimes(1)
  })

  it('keeps a save that the server confirmed while an older list answer was on its way', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'on', account: newAccountSummary } })
    jest.mocked(saveFavouriteGame).mockResolvedValue({ ok: true, data: undefined })
    let olderList: (result: AccountApiResult<FavouritesResponse>) => void = () => undefined
    jest.mocked(listFavouriteGameIds).mockReturnValue(
      new Promise((resolve) => {
        olderList = resolve
      }),
    )
    const user = userEvent.setup()
    renderAccount(<SaveKingdom />)
    await waitForSession('account')

    await user.click(screen.getByRole('button', { name: 'Save Kingdom' }))
    await act(() => Promise.resolve(olderList({ ok: true, data: { gameIds: ['zeta'] } })))

    await waitFor(() =>
      expect(screen.getByTestId('session')).toHaveTextContent('account kingdom,zeta'),
    )
  })

  it('shows the gate with one Log in button and opens the dialog one time for a guest', async () => {
    const user = userEvent.setup()
    renderAccount(<AccountGate />)
    await waitForSession('guest')

    expect(await screen.findByRole('dialog', { name: text.logIn })).toBeInTheDocument()
    expect(screen.getByText(text.gateNotice)).toBeInTheDocument()

    await user.click(within(accountDialog()).getByRole('button', { name: text.close }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: text.logIn })).toBeInTheDocument()
  })

  it('shows no gate while accounts are off or for an account', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'off', account: null } })
    const { unmount } = renderAccount(<AccountGate />)
    await waitForSession('off')
    expect(screen.queryByText(text.gateNotice)).not.toBeInTheDocument()
    unmount()

    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'on', account: newAccountSummary } })
    renderAccount(<AccountGate />)
    await waitForSession('account')
    expect(screen.queryByText(text.gateNotice)).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
