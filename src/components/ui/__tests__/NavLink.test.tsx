import { render, screen } from '@testing-library/react'

import { NavLink } from '../NavLink'

describe('NavLink', () => {
  it('marks only the current link with aria-current', () => {
    render(
      <>
        <NavLink href="/" placement="header" current>
          Casino
        </NavLink>
        <NavLink href="/" placement="header">
          Rewards
        </NavLink>
      </>,
    )

    expect(screen.getByRole('link', { name: 'Casino' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Rewards' })).not.toHaveAttribute('aria-current')
  })
})
