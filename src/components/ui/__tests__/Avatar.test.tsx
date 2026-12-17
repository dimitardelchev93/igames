import { render, screen } from '@testing-library/react'

import { Avatar } from '../Avatar'

describe('Avatar', () => {
  it('shows up to three capital initials', () => {
    render(<Avatar initials=" apx q " label="Account of APX" />)

    expect(screen.getByRole('img', { name: 'Account of APX' })).toHaveTextContent('APX')
  })

  it('shows the placeholder figure without initials', () => {
    render(<Avatar label="Account" />)

    const avatar = screen.getByRole('img', { name: 'Account' })
    expect(avatar).toHaveTextContent(/^$/)
    expect(avatar.innerHTML).toContain('<svg')
  })

  it('is hidden from screen readers when the control around it has the name', () => {
    render(
      <button type="button">
        <Avatar initials="AP" />
        My account
      </button>,
    )

    expect(screen.getByRole('button')).toHaveAccessibleName('My account')
  })
})
