import { render, screen, within } from '@testing-library/react'

import {
  articleHeadingId,
  catalogueHeadingId,
  mainContentId,
  providersHeadingId,
} from '@/config/landmarks'
import { layoutSlotAttribute } from '@/config/layoutSlots'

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

describe('GamesPageShell background', () => {
  it('puts the background in main, hidden from assistive technology', () => {
    render(
      <GamesPageShell background={<p>Background slot</p>}>
        <span>Page content</span>
      </GamesPageShell>,
    )

    expect(screen.getByRole('main')).toContainElement(screen.getByText('Background slot'))
    expect(screen.queryByRole('paragraph')).toBeNull()
    expect(screen.getByRole('paragraph', { hidden: true })).toHaveTextContent('Background slot')
  })
})

describe('GamesPageShell regions', () => {
  it('renders no region element for an empty slot', () => {
    render(
      <GamesPageShell
        promotions={{ label: 'Promotions', content: null }}
        categories={{ label: 'Game categories', content: '' }}
        catalogue={null}
        article={false}
        providers={undefined}
      />,
    )

    expect(screen.queryAllByRole('region')).toHaveLength(0)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toBeEmptyDOMElement()
    expect(screen.getByRole('contentinfo')).toBeEmptyDOMElement()
  })

  it('gives each region its element, accessible name and slot name', () => {
    render(
      <GamesPageShell
        header={<p>Header</p>}
        promotions={{ label: 'Promotions', content: <p>Panels</p> }}
        categories={{ label: 'Game categories', content: <p>Chips</p> }}
        catalogue={<h1 id={catalogueHeadingId}>Casino Games</h1>}
        article={<h2 id={articleHeadingId}>Casino games</h2>}
        providers={<h2 id={providersHeadingId}>Game providers</h2>}
        footer={<p>Footer</p>}
      />,
    )

    const main = within(screen.getByRole('main'))
    const regions = [
      [screen.getByRole('banner'), 'header'],
      [main.getByRole('region', { name: 'Promotions' }), 'promotions'],
      [main.getByRole('navigation', { name: 'Game categories' }), 'categories'],
      [main.getByRole('region', { name: 'Casino Games' }), 'catalogue'],
      [main.getByRole('region', { name: 'Casino games' }), 'article'],
      [
        within(screen.getByRole('contentinfo')).getByRole('region', { name: 'Game providers' }),
        'providers',
      ],
    ] as const
    for (const [region, slotName] of regions) {
      expect(region).toHaveAttribute(layoutSlotAttribute, slotName)
    }
    expect(screen.getByText('Footer')).toBeInTheDocument()
  })
})
