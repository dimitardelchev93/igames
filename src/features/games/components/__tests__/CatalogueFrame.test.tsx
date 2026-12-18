import { render, screen } from '@testing-library/react'

import { layoutSlotAttribute } from '@/config/layoutSlots'

import { CatalogueFrame } from '../CatalogueFrame'

function readSlotNames(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll(`[${layoutSlotAttribute}]`)].map((slot) =>
    slot.getAttribute(layoutSlotAttribute),
  )
}

describe('CatalogueFrame', () => {
  it('renders the slots in reading order: heading, sidebar, toolbar, results, Load More', () => {
    const { container } = render(
      <CatalogueFrame
        heading={<h1>Casino Games</h1>}
        sidebar={<p>Filters</p>}
        toolbar={<p>Sort</p>}
        results={<p>Results</p>}
        loadMore={<button type="button">Load More</button>}
      />,
    )

    expect(readSlotNames(container)).toEqual([
      'heading',
      'sidebar',
      'toolbar',
      'results',
      'loadMore',
    ])
    expect(screen.getByRole('button', { name: 'Load More' })).toBeInTheDocument()
  })

  it('renders no element for an empty slot', () => {
    const { container } = render(<CatalogueFrame heading={<h1>Casino Games</h1>} results={null} />)

    expect(readSlotNames(container)).toEqual(['heading'])
  })
})
