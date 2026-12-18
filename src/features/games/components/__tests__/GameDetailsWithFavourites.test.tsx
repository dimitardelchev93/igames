import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  readAccountSession,
  registerAccount,
  saveFavouriteGame,
  signInAccount,
} from '@/features/account/api/accountClient'
import { AccountProvider } from '@/features/account/components/AccountProvider'
import {
  accountAccepted,
  accountRefused,
  newAccountSummary,
} from '@/features/account/fixtures/accountFixtures'
import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'
import { defaultCatalogueFilters } from '@/features/games/utils/catalogueFilters'
import { englishDictionary } from '@/i18n/dictionaries/en'

import { CatalogueProvider } from '../CatalogueProvider'
import { CatalogueSection } from '../CatalogueSection'
import { GameDetailsWithFavourites } from '../GameDetailsWithFavourites'

jest.mock('@/features/account/api/accountClient', () => ({
  ...jest.requireActual<object>('@/features/account/api/accountClient'),
  readAccountSession: jest.fn(),
  signInAccount: jest.fn(),
  registerAccount: jest.fn(),
  saveFavouriteGame: jest.fn(),
  listFavouriteGameIds: jest.fn(),
  listRewards: jest.fn(),
  listNotifications: jest.fn(),
}))

const text = englishDictionary.account
const GAME = 'Kingdom'
const VALID_PASSWORD = 'synthetic-pass-1'

/**
 * jsdom has no modal dialog and lays nothing out. The stubs open and close
 * the dialog and give each element a box, so the tests see the views; the
 * browser tests cover the modal behaviour.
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

function signedInAs(account: typeof newAccountSummary | null) {
  jest.mocked(readAccountSession).mockResolvedValue({ ok: true, data: { accounts: 'on', account } })
}

beforeEach(() => {
  window.history.replaceState(null, '', '/casino?game=kingdom')
  signedInAs(null)
  jest.mocked(signInAccount).mockResolvedValue(accountAccepted())
  jest.mocked(registerAccount).mockResolvedValue(accountAccepted())
  jest.mocked(saveFavouriteGame).mockResolvedValue({ ok: true, data: undefined })
  jest.mocked(listFavouriteGameIds).mockResolvedValue({ ok: true, data: { gameIds: [] } })
  jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(listNotifications).mockResolvedValue({ ok: true, data: { items: [] } })
})

function renderGamesPage() {
  return render(
    <AccountProvider language="en" text={text}>
      <CatalogueProvider
        catalogue={fixtureCatalogue}
        language="en"
        text={englishDictionary.catalogue}
        initialState={{ filters: defaultCatalogueFilters, openGameId: 'kingdom' }}
      >
        <CatalogueSection gameDetails={<GameDetailsWithFavourites />} />
      </CatalogueProvider>
    </AccountProvider>,
  )
}

function detailsDialog() {
  return screen.getByRole('dialog')
}

async function pressSave() {
  const user = userEvent.setup()
  await user.click(
    await within(detailsDialog()).findByRole('button', { name: text.saveToFavourites }),
  )
  return user
}

async function fillCredentials(user: ReturnType<typeof userEvent.setup>) {
  await user.type(within(detailsDialog()).getByLabelText(text.alias), 'mika-k')
  await user.type(within(detailsDialog()).getByLabelText(text.password), VALID_PASSWORD)
}

describe('the save action of the game details', () => {
  it('shows Sign in to save to a guest and saves the game once after the sign-in', async () => {
    renderGamesPage()

    const user = await pressSave()
    expect(detailsDialog()).toHaveAccessibleName(text.signInToSave.replace('{game}', GAME))
    expect(saveFavouriteGame).not.toHaveBeenCalled()

    await fillCredentials(user)
    await user.click(within(detailsDialog()).getByRole('button', { name: text.logIn }))

    expect(await within(detailsDialog()).findByText(text.savedToFavourites)).toBeInTheDocument()
    expect(detailsDialog()).toHaveAccessibleName(GAME)
    expect(saveFavouriteGame).toHaveBeenCalledTimes(1)
    expect(saveFavouriteGame).toHaveBeenCalledWith('kingdom', expect.anything())
  })

  it('saves the game once after a registration in the same view', async () => {
    renderGamesPage()

    const user = await pressSave()
    await user.click(within(detailsDialog()).getByRole('button', { name: text.createAccount }))
    await fillCredentials(user)
    await user.click(within(detailsDialog()).getByRole('button', { name: text.createAccount }))

    expect(await within(detailsDialog()).findByText(text.savedToFavourites)).toBeInTheDocument()
    expect(registerAccount).toHaveBeenCalledTimes(1)
    expect(saveFavouriteGame).toHaveBeenCalledTimes(1)
  })

  it('keeps the waiting save after a wrong password', async () => {
    jest.mocked(signInAccount).mockResolvedValueOnce(accountRefused('invalid_credentials', 401))
    renderGamesPage()

    const user = await pressSave()
    await fillCredentials(user)
    await user.click(within(detailsDialog()).getByRole('button', { name: text.logIn }))

    expect(await within(detailsDialog()).findByText(text.errors.invalidCredentials)).toBeVisible()
    expect(detailsDialog()).toHaveAccessibleName(text.signInToSave.replace('{game}', GAME))
    expect(saveFavouriteGame).not.toHaveBeenCalled()
  })

  it('goes back to the details and discards the waiting save with Back or Escape', async () => {
    renderGamesPage()

    const user = await pressSave()
    await user.click(
      within(detailsDialog()).getByRole('button', {
        name: text.backToGame.replace('{game}', GAME),
      }),
    )
    expect(detailsDialog()).toHaveAccessibleName(GAME)

    await user.click(within(detailsDialog()).getByRole('button', { name: text.saveToFavourites }))
    act(() => {
      detailsDialog().dispatchEvent(new Event('cancel', { cancelable: true }))
    })
    expect(detailsDialog()).toHaveAccessibleName(GAME)
    expect(detailsDialog()).toHaveAttribute('open')
    expect(saveFavouriteGame).not.toHaveBeenCalled()
  })

  it('clears the typed values when the visitor goes back to the details', async () => {
    jest.mocked(signInAccount).mockResolvedValue(accountRefused('invalid_credentials', 401))
    renderGamesPage()
    const user = await pressSave()
    await fillCredentials(user)
    await user.click(within(detailsDialog()).getByRole('button', { name: text.logIn }))
    expect(await within(detailsDialog()).findByText(text.errors.invalidCredentials)).toBeVisible()

    act(() => {
      detailsDialog().dispatchEvent(new Event('cancel', { cancelable: true }))
    })
    expect(detailsDialog()).toHaveAccessibleName(GAME)
    await user.click(within(detailsDialog()).getByRole('button', { name: text.saveToFavourites }))

    expect(within(detailsDialog()).getByLabelText(text.alias)).toHaveValue('')
    expect(within(detailsDialog()).getByLabelText(text.password)).toHaveValue('')
    expect(
      within(detailsDialog()).queryByText(text.errors.invalidCredentials),
    ).not.toBeInTheDocument()
  })

  it('saves at once for an account and shows Saved only after the server confirmed it', async () => {
    signedInAs(newAccountSummary)
    let confirm: () => void = () => undefined
    jest.mocked(saveFavouriteGame).mockReturnValue(
      new Promise((resolve) => {
        confirm = () => resolve({ ok: true, data: undefined })
      }),
    )
    renderGamesPage()

    await pressSave()

    expect(within(detailsDialog()).queryByText(text.savedToFavourites)).not.toBeInTheDocument()
    await act(() => Promise.resolve(confirm()))
    expect(await within(detailsDialog()).findByText(text.savedToFavourites)).toBeInTheDocument()
  })

  it('offers Retry after a failed save and keeps the account signed in', async () => {
    signedInAs(newAccountSummary)
    jest.mocked(saveFavouriteGame).mockResolvedValueOnce(accountRefused('server_busy', 503))
    renderGamesPage()

    const user = await pressSave()
    expect(await within(detailsDialog()).findByText(text.saveFailed)).toBeVisible()

    await user.click(within(detailsDialog()).getByRole('button', { name: text.retry }))
    expect(await within(detailsDialog()).findByText(text.savedToFavourites)).toBeInTheDocument()
    expect(saveFavouriteGame).toHaveBeenCalledTimes(2)
  })

  it('offers Save again after another tab removed the saved game, with no reload', async () => {
    signedInAs(newAccountSummary)
    renderGamesPage()
    await pressSave()
    expect(await within(detailsDialog()).findByText(text.savedToFavourites)).toBeInTheDocument()
    expect('BroadcastChannel' in window).toBe(false)
    jest.mocked(listFavouriteGameIds).mockResolvedValue({ ok: true, data: { gameIds: [] } })

    act(() => {
      window.dispatchEvent(new Event('focus'))
    })

    await waitFor(() => expect(listFavouriteGameIds).toHaveBeenCalledTimes(2))
    await waitFor(() =>
      expect(
        within(detailsDialog()).getByRole('button', { name: text.saveToFavourites }),
      ).not.toHaveAttribute('aria-busy'),
    )
    expect(within(detailsDialog()).queryByText(text.savedToFavourites)).not.toBeInTheDocument()
  })

  it('shows Saved for a game that is already a favourite', async () => {
    signedInAs(newAccountSummary)
    jest
      .mocked(listFavouriteGameIds)
      .mockResolvedValue({ ok: true, data: { gameIds: ['kingdom'] } })
    renderGamesPage()

    await waitFor(() =>
      expect(within(detailsDialog()).getByText(text.savedToFavourites)).toBeInTheDocument(),
    )
    expect(
      within(detailsDialog()).queryByRole('button', { name: text.saveToFavourites }),
    ).not.toBeInTheDocument()
  })

  it('shows no save action while accounts are off', async () => {
    jest
      .mocked(readAccountSession)
      .mockResolvedValue({ ok: true, data: { accounts: 'off', account: null } })
    renderGamesPage()

    await waitFor(() => expect(readAccountSession).toHaveBeenCalled())
    await act(() => Promise.resolve())
    expect(
      within(detailsDialog()).queryByRole('button', { name: text.saveToFavourites }),
    ).not.toBeInTheDocument()
  })
})
