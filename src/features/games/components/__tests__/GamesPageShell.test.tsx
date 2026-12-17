import { render, screen } from '@testing-library/react'

import { mainContentId } from '@/config/landmarks'

import { GamesPageShell } from '../GamesPageShell'

describe('GamesPageShell', () => {
  it('renders the banner, main and content information landmarks without slot content', () => {
    render(<GamesPageShell>{null}</GamesPageShell>)

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('makes main the focusable skip link target', () => {
    render(<GamesPageShell>{null}</GamesPageShell>)

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', mainContentId)
    expect(main).toHaveAttribute('tabindex', '-1')
  })

  it('places the header, footer and children in their landmarks', () => {
    render(
      <GamesPageShell header={<p>Header slot</p>} footer={<p>Footer slot</p>}>
        <p>Page content</p>
      </GamesPageShell>,
    )

    expect(screen.getByRole('banner')).toContainElement(screen.getByText('Header slot'))
    expect(screen.getByRole('contentinfo')).toContainElement(screen.getByText('Footer slot'))
    expect(screen.getByRole('main')).toContainElement(screen.getByText('Page content'))
  })
})
