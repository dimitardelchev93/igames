import { render, screen } from '@testing-library/react'

import { gamesPagePath } from '@/config/routes'

import HomeRoute from '../page'

describe('Home page route', () => {
  it('shows Homepage as the only level-one heading inside main', () => {
    render(<HomeRoute />)

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Homepage')
    expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
  })

  it('links to the Games page with the words Casino Games', () => {
    render(<HomeRoute />)

    expect(screen.getByRole('link', { name: 'Casino Games' })).toHaveAttribute(
      'href',
      gamesPagePath,
    )
  })
})
