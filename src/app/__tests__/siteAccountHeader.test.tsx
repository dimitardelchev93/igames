import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  listFavouriteGameIds,
  listNotifications,
  listRewards,
  markRewardRead,
  readAccountSession,
  type AccountApiResult,
} from '@/features/account/api/accountClient'
import { newAccountSummary } from '@/features/account/fixtures/accountFixtures'
import { guestAccountDisplay } from '@/features/header/accountDisplay'
import { HeaderControls } from '@/features/header/components/HeaderControls'
import { headerAddresses, primaryNavigationLinks } from '@/features/header/headerNavigation'
import { describeUnread } from '@/features/header/headerText'
import { getDictionary } from '@/i18n/dictionaryLoader'

import { SiteAccountProvider } from '../[lang]/SiteAccountProvider'

jest.mock('@/features/account/api/accountClient', () => ({
  ...jest.requireActual<object>('@/features/account/api/accountClient'),
  readAccountSession: jest.fn(),
  listFavouriteGameIds: jest.fn(),
  listRewards: jest.fn(),
  listNotifications: jest.fn(),
  markRewardRead: jest.fn(),
  markNotificationRead: jest.fn(),
}))

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const dictionary = getDictionary('en')
const lost = {
  ok: false,
  error: { code: 'network_error', message: 'lost', status: 0 },
} as const satisfies AccountApiResult<never>

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub
  Element.prototype.scrollIntoView = jest.fn()
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 40, 40)] as unknown as DOMRectList)
})

beforeEach(() => {
  jest
    .mocked(readAccountSession)
    .mockResolvedValue({ ok: true, data: { accounts: 'on', account: newAccountSummary } })
  jest.mocked(listFavouriteGameIds).mockResolvedValue({ ok: true, data: { gameIds: [] } })
  jest.mocked(listRewards).mockResolvedValue({ ok: true, data: { items: [] } })
  jest.mocked(listNotifications).mockResolvedValue({ ok: true, data: { items: [] } })
})

function renderHeader() {
  return render(
    <SiteAccountProvider language="en" text={dictionary.account}>
      <HeaderControls
        account={guestAccountDisplay}
        text={dictionary.header}
        accountText={dictionary.account}
        links={primaryNavigationLinks('en', '/casino')}
        addresses={headerAddresses('en')}
        depositLabel={dictionary.common.pageNames.deposit}
      />
    </SiteAccountProvider>,
  )
}

function firstPanel(name: string): HTMLElement {
  const [panel] = screen.getAllByRole('dialog', { name })
  if (!panel) throw new Error(`No panel named ${name}`)
  return panel
}

async function openList(name: RegExp) {
  const user = userEvent.setup()
  await waitFor(() =>
    expect(screen.getByRole('button', { name: dictionary.header.myAccount })).toHaveAccessibleName(
      dictionary.header.myAccount,
    ),
  )
  const [trigger] = screen.getAllByRole('button', { name })
  if (!trigger) throw new Error(`No button named ${String(name)}`)
  await user.click(trigger)
  return user
}

describe('5. the rewards and notifications lists of an account', () => {
  it('shows a failed rewards read apart from an empty list, with Retry that keeps focus in the panel', async () => {
    jest
      .mocked(listRewards)
      .mockResolvedValueOnce(lost)
      .mockResolvedValue({ ok: true, data: { items: [{ id: 'level-up-bonus', read: true }] } })
    renderHeader()
    await waitFor(() => expect(listRewards).toHaveBeenCalledTimes(1))

    const user = await openList(new RegExp(`^${dictionary.header.rewards}`))
    const panel = firstPanel(dictionary.header.rewards)

    expect(within(panel).queryByText(dictionary.header.rewardsEmpty)).not.toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: dictionary.account.retry }))
    expect(
      await within(panel).findByText(dictionary.header.items['level-up-bonus'].title),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(within(panel).getByText(dictionary.header.rewards, { selector: 'p' })).toHaveFocus(),
    )
  })

  it('shows a failed notifications read apart from an empty list, with Retry', async () => {
    jest.mocked(listNotifications).mockResolvedValue(lost)
    renderHeader()
    await waitFor(() => expect(listNotifications).toHaveBeenCalledTimes(1))

    await openList(new RegExp(`^${dictionary.header.infoCentre}`))
    const panel = firstPanel(dictionary.header.infoCentre)

    expect(within(panel).queryByText(dictionary.header.infoCentreEmpty)).not.toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: dictionary.account.retry })).toBeVisible()
  })
})

describe('6. the unread badges of an account', () => {
  const rewardsName = (count: number) =>
    describeUnread(dictionary.header, dictionary.header.rewards, count)

  it('counts a reward again when its read mark fails, and the next opening tries again', async () => {
    jest.mocked(readAccountSession).mockResolvedValue({
      ok: true,
      data: { accounts: 'on', account: { ...newAccountSummary, unreadRewards: 1 } },
    })
    jest
      .mocked(listRewards)
      .mockResolvedValue({ ok: true, data: { items: [{ id: 'level-up-bonus', read: false }] } })
    jest
      .mocked(markRewardRead)
      .mockResolvedValueOnce(lost)
      .mockResolvedValue({ ok: true, data: undefined })
    const user = userEvent.setup()
    renderHeader()
    await waitFor(() => expect(listRewards).toHaveBeenCalledTimes(1))
    const rewards = await screen.findByRole('button', { name: rewardsName(1) })

    await user.click(rewards)
    await waitFor(() => expect(markRewardRead).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(rewards).toHaveAccessibleName(rewardsName(1)))

    await user.click(rewards)
    await user.click(rewards)
    await waitFor(() => expect(markRewardRead).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(rewards).toHaveAccessibleName(rewardsName(0)))
  })
})
