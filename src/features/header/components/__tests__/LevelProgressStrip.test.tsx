import { render, screen, within } from '@testing-library/react'

import { getDictionary } from '@/i18n/dictionaryLoader'

import { guestAccountDisplay } from '../../accountDisplay'
import { headerAddresses } from '../../headerNavigation'
import {
  accountsOffDisplay,
  checkingAccountDisplay,
  newAccountDisplay,
  seededAccountDisplay,
  unavailableAccountDisplay,
  wideAccountDisplay,
} from '../../fixtures/accountDisplayFixtures'
import { LevelProgressStrip } from '../LevelProgressStrip'

const english = getDictionary('en').header
const rewardsHref = headerAddresses('en').rewards

describe('LevelProgressStrip', () => {
  it('shows the values of an account: one link for the level and the progress, and the reward', () => {
    const { container } = render(
      <LevelProgressStrip
        account={seededAccountDisplay}
        text={english}
        rewardsHref={rewardsHref}
      />,
    )

    const link = screen.getByRole('link', { name: 'Rewards, level 7, 82% to the next level' })
    expect(link).toHaveAttribute('href', '/rewards')
    const bar = within(link).getByRole('progressbar')
    expect(bar).toHaveAttribute('value', '82')
    expect(bar).toHaveAttribute('aria-valuetext', '82%')
    expect(container).toHaveTextContent('Level 7')
    expect(container).toHaveTextContent('Next 10 FS')
  })

  it('shows a new account with level 0, no progress and no reward', () => {
    const { container } = render(
      <LevelProgressStrip account={newAccountDisplay} text={english} rewardsHref={rewardsHref} />,
    )

    expect(
      screen.getByRole('link', { name: 'Rewards, level 0, 0% to the next level' }),
    ).toBeInTheDocument()
    expect(screen.getByText(english.noReward)).toBeInTheDocument()
    expect(container).not.toHaveTextContent('FS')
  })

  it('shows the widest values in Finnish', () => {
    const finnish = getDictionary('fi').header
    const { container } = render(
      <LevelProgressStrip
        account={wideAccountDisplay}
        text={finnish}
        rewardsHref={headerAddresses('fi').rewards}
      />,
    )

    expect(screen.getByRole('link')).toHaveAttribute('href', '/fi/rewards')
    expect(container).toHaveTextContent('Taso 99')
    expect(container).toHaveTextContent('Seuraava 250 IK')
  })

  it('keeps each part and shows no value while the session check runs', () => {
    render(
      <LevelProgressStrip
        account={checkingAccountDisplay}
        text={english}
        rewardsHref={rewardsHref}
      />,
    )

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getByText(english.loading)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { hidden: true })).toHaveAttribute('value', '0')
  })

  it.each([
    ['a guest', guestAccountDisplay],
    ['an outage', unavailableAccountDisplay],
    ['accounts off', accountsOffDisplay],
  ])('shows no strip for %s', (_state, account) => {
    render(<LevelProgressStrip account={account} text={english} rewardsHref={rewardsHref} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.queryByText(english.loading)).not.toBeVisible()
  })
})
