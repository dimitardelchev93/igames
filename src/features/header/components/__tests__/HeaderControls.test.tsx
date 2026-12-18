import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { getDictionary } from '@/i18n/dictionaryLoader'

import { guestAccountDisplay, type AccountDisplay } from '../../accountDisplay'
import {
  checkingAccountDisplay,
  newAccountDisplay,
  seededAccountDisplay,
} from '../../fixtures/accountDisplayFixtures'
import { headerAddresses, primaryNavigationLinks } from '../../headerNavigation'
import { HeaderControls } from '../HeaderControls'

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/**
 * jsdom has no top layer, no popover API and no layout. These stubs open
 * and close the dialog element and give each element one box. Each panel
 * then uses the fallback of the popover; the browser tests cover the rest.
 */
beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub
  Element.prototype.scrollIntoView = jest.fn()
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 40, 40)] as unknown as DOMRectList)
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

afterAll(() => {
  jest.restoreAllMocks()
})

/**
 * The open drawer of the phone menu with this name. jsdom does not hide a
 * closed popover, so a panel of the row can have the same role and name.
 */
function getDrawer(name: string): HTMLElement {
  const drawer = screen
    .getAllByRole('dialog', { name })
    .find((dialog) => dialog.tagName === 'DIALOG')
  if (!drawer) {
    throw new Error(`No open drawer named ${name}`)
  }
  return drawer
}

function renderControls(
  account: AccountDisplay = guestAccountDisplay,
  language: 'en' | 'fi' = 'en',
) {
  const dictionary = getDictionary(language)
  return render(
    <HeaderControls
      account={account}
      text={dictionary.header}
      accountText={dictionary.account}
      links={primaryNavigationLinks(language, '/casino')}
      addresses={headerAddresses(language)}
      depositLabel={dictionary.common.pageNames.deposit}
      accountActions={<p>Sign-in actions</p>}
    />,
  )
}

describe('HeaderControls in the row', () => {
  it('shows the panel buttons with their counts, Deposit and the account button', () => {
    renderControls()

    expect(screen.getByRole('button', { name: 'Wheel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rewards, 2 new' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Info centre, 2 new' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Deposit' })).toHaveAttribute('href', '/deposit')
    expect(screen.getByRole('button', { name: 'My account' })).toBeInTheDocument()
  })

  it('opens the rewards list and sets its count to 0; the other count stays', async () => {
    const user = userEvent.setup()
    renderControls()

    await user.click(screen.getByRole('button', { name: 'Rewards, 2 new' }))

    const panel = screen.getByRole('dialog', { name: 'Rewards' })
    expect(within(panel).getByText('Welcome free spins')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: 'Open Rewards' })).toHaveAttribute(
      'href',
      '/rewards',
    )
    expect(screen.getByRole('button', { name: 'Rewards' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Info centre, 2 new' })).toBeInTheDocument()
  })

  it('shows the guest preview in the account panel, with the slot and Profile', async () => {
    const user = userEvent.setup()
    renderControls()

    await user.click(screen.getByRole('button', { name: 'My account' }))

    const panel = screen.getByRole('dialog', { name: 'Guest preview' })
    expect(within(panel).getByRole('progressbar')).toHaveAttribute('value', '82')
    expect(within(panel).getByText('Sign-in actions')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile')
  })

  it('names the account panel of a signed-in account with its alias', async () => {
    const user = userEvent.setup()
    renderControls(seededAccountDisplay)

    await user.click(screen.getByRole('button', { name: 'My account' }))

    const panel = screen.getByRole('dialog', { name: 'My account' })
    expect(within(panel).getByText('demo')).toBeInTheDocument()
  })

  it('shows a new account with no counts and the empty lists', async () => {
    const user = userEvent.setup()
    renderControls(newAccountDisplay)

    await user.click(screen.getByRole('button', { name: 'Info centre' }))

    const panel = screen.getByRole('dialog', { name: 'Info centre' })
    expect(within(panel).getByText(getDictionary('en').header.infoCentreEmpty)).toBeInTheDocument()
    expect(within(panel).queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('shows no counts and no initials while the session check runs', () => {
    renderControls(checkingAccountDisplay)

    expect(screen.getByRole('button', { name: 'Rewards' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'My account' })).toHaveAttribute('aria-busy', 'true')
  })
})

describe('HeaderControls phone menu', () => {
  it('opens the menu with the links, the actions, Deposit and My account in order', async () => {
    const user = userEvent.setup()
    renderControls()

    await user.click(screen.getByRole('button', { name: 'Menu' }))

    const menu = screen.getByRole('dialog', { name: 'Menu' })
    const names = within(menu)
      .getAllByRole('link')
      .concat(within(menu).getAllByRole('button'))
      .sort((first, second) =>
        first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      )
      .map((control) => control.getAttribute('aria-label') ?? control.textContent)
    expect(names).toEqual([
      'Close menu',
      'Casino',
      'Sports',
      'Live casino',
      'Rewards',
      'Wheel',
      'Rewards, 2 new',
      'Info centre, 2 new',
      'Deposit',
      'APMy account',
    ])
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('shows a panel as a view of the same dialog and goes back to the menu', async () => {
    const user = userEvent.setup()
    renderControls()
    await user.click(screen.getByRole('button', { name: 'Menu' }))

    await user.click(
      within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('button', {
        name: 'Info centre, 2 new',
      }),
    )

    const view = getDrawer('Info centre')
    expect(within(view).getByText('New games')).toBeInTheDocument()
    expect(within(view).getByRole('button', { name: 'Back to menu' })).toHaveFocus()
    expect(
      screen.getAllByRole('dialog').filter((dialog) => dialog.tagName === 'DIALOG'),
    ).toHaveLength(1)

    await user.click(within(view).getByRole('button', { name: 'Back to menu' }))
    const menu = getDrawer('Menu')
    expect(within(menu).getByRole('button', { name: 'Info centre' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Info centre' })).toHaveLength(2)
  })

  it('closes and returns focus to the menu button', async () => {
    const user = userEvent.setup()
    renderControls(guestAccountDisplay, 'fi')
    await user.click(screen.getByRole('button', { name: 'Valikko' }))

    await user.click(screen.getByRole('button', { name: 'Sulje valikko' }))

    expect(screen.queryByRole('dialog', { name: 'Valikko' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Valikko' })).toHaveFocus()
  })
})
