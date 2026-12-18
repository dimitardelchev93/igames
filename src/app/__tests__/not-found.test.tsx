import { render, screen } from '@testing-library/react'

import { mainContentId } from '@/config/landmarks'
import { gamesPagePath } from '@/config/routes'

import NotFound, { metadata } from '../not-found'

describe('Not found page', () => {
  it('gives the skip link its target', () => {
    render(<NotFound />)

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', mainContentId)
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('names the problem and links back to the games', () => {
    render(<NotFound />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found')
    expect(screen.getByRole('link', { name: 'Back to Casino Games' })).toHaveAttribute(
      'href',
      gamesPagePath,
    )
  })

  it('has its own document title', () => {
    expect(metadata.title).toBe('Page not found')
  })
})
