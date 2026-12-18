import { render, screen } from '@testing-library/react'

import GamesPage, { metadata } from '../casino/page'

describe('Games page route', () => {
  it('shows Casino Games as the only level-one heading inside main', () => {
    render(<GamesPage />)

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Casino Games')
    expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
  })

  it('has its own document title', () => {
    expect(metadata.title).toBe('Casino Games')
  })
})
