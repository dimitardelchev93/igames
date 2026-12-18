import { render, screen } from '@testing-library/react'

import { NavLink } from '../NavLink'
import { localizedRoute } from '@/i18n/languageAddress'

const gamesPageRoute = localizedRoute('/casino', 'en')

describe('NavLink', () => {
  it('marks only the current link with aria-current', () => {
    render(
      <>
        <NavLink href={gamesPageRoute} placement="header" current>
          Casino
        </NavLink>
        <NavLink href={gamesPageRoute} placement="header">
          Rewards
        </NavLink>
      </>,
    )

    expect(screen.getByRole('link', { name: 'Casino' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Rewards' })).not.toHaveAttribute('aria-current')
  })
})
