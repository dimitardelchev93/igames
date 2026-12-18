import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { getCatalogue } from '@/content/catalogueLoader'
import { fixtureCatalogue } from '@/features/games/fixtures/catalogueFixtures'
import type { Catalogue, CatalogueFilters } from '@/features/games/types/catalogue'
import { defaultCatalogueFilters } from '@/features/games/utils/catalogueFilters'
import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'
import type { Language } from '@/i18n/languages'

import { CatalogueProvider } from '../CatalogueProvider'
import { CatalogueSection } from '../CatalogueSection'
import { CategoryStrip } from '../CategoryStrip'

/**
 * jsdom has no modal dialog and lays nothing out. The stubs open and close
 * the dialog and give each element a box, so the components see the sidebar
 * and the controls as shown. The browser tests cover the layout, the
 * presentations and the modal behaviour.
 */
beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn()
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList)
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
})

beforeEach(() => {
  window.history.replaceState(null, '', '/casino')
})

type RenderOptions = Readonly<{
  catalogue?: Catalogue
  language?: Language
  filters?: Partial<CatalogueFilters>
  openGameId?: string | null
}>

function renderCatalogue({
  catalogue = fixtureCatalogue,
  language = 'en',
  filters = {},
  openGameId = null,
}: RenderOptions = {}) {
  const dictionary = language === 'en' ? englishDictionary : finnishDictionary
  return render(
    <CatalogueProvider
      catalogue={catalogue}
      language={language}
      text={dictionary.catalogue}
      initialState={{ filters: { ...defaultCatalogueFilters, ...filters }, openGameId }}
    >
      <nav aria-label={dictionary.catalogue.categoriesLabel}>
        <CategoryStrip />
      </nav>
      <CatalogueSection heading={<h1>{dictionary.common.pageNames.games}</h1>} />
    </CatalogueProvider>,
  )
}

function tileNames(): string[] {
  const grid = screen.getByRole('list', { name: englishDictionary.catalogue.gamesLabel })
  return within(grid)
    .getAllByRole('link')
    .map((link) => link.getAttribute('data-game-id') ?? '')
}

function sidebar() {
  return screen.getByRole('complementary', { name: 'Filters' })
}

describe('the Games catalogue', () => {
  it('links each category to its address and marks the chosen one', () => {
    renderCatalogue({ filters: { category: 'hot' } })

    const categories = screen.getByRole('navigation', { name: 'Game categories' })
    expect(within(categories).getByRole('link', { name: 'Hot' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(categories).getByRole('link', { name: 'Table' })).toHaveAttribute(
      'href',
      '/casino?category=table',
    )
    expect(within(categories).getByRole('link', { name: 'All' })).toHaveAttribute('href', '/casino')
  })

  it('changes the category in place and adds a history entry', async () => {
    const user = userEvent.setup()
    renderCatalogue()
    const entries = window.history.length

    await user.click(screen.getByRole('link', { name: 'Table' }))

    expect(tileNames()).toEqual(['alpha-9', 'kings-luck'])
    expect(screen.getAllByText('2 Results')[0]).toBeInTheDocument()
    expect(window.location.search).toBe('?category=table')
    expect(window.history.length).toBe(entries + 1)
    expect(screen.getByRole('status')).toHaveTextContent('2 Results')
  })

  it('reads the address again on Back', () => {
    renderCatalogue({ filters: { category: 'hot' } })

    act(() => {
      window.history.replaceState(null, '', '/casino?category=table')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(tileNames()).toEqual(['alpha-9', 'kings-luck'])
  })

  it('filters by the checked suppliers and shows a chip for each one', async () => {
    const user = userEvent.setup()
    renderCatalogue()

    await user.click(within(sidebar()).getByRole('checkbox', { name: 'Beta Studio' }))

    expect(screen.getAllByText('4 Results')[0]).toBeInTheDocument()
    expect(window.location.search).toBe('?suppliers=beta-studio')
    const chips = screen.getByRole('list', { name: 'Active filters' })
    expect(within(chips).getByRole('button', { name: 'Remove Beta Studio' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear suppliers' })).not.toBeInTheDocument()

    await user.click(within(sidebar()).getByRole('checkbox', { name: 'Alpha Games' }))

    expect(
      within(chips)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Remove Alpha Games', 'Remove Beta Studio'])
    expect(screen.getByRole('button', { name: 'Clear suppliers' })).toBeInTheDocument()
  })

  it('clears the suppliers above the results and keeps the category and the sort', async () => {
    const user = userEvent.setup()
    renderCatalogue({
      filters: { category: 'hot', suppliers: ['alpha-games', 'beta-studio'], sort: 'a-z' },
    })

    await user.click(screen.getByRole('button', { name: 'Clear suppliers' }))
    await act(() => new Promise(requestAnimationFrame))

    expect(window.location.search).toBe('?category=hot&sort=a-z')
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveFocus()
  })

  it('moves focus to the next chip after a removal, then to the Filters button', async () => {
    const user = userEvent.setup()
    renderCatalogue({ filters: { suppliers: ['alpha-games', 'beta-studio'] } })

    await user.click(screen.getByRole('button', { name: 'Remove Alpha Games' }))
    await act(() => new Promise(requestAnimationFrame))
    expect(screen.getByRole('button', { name: 'Remove Beta Studio' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Remove Beta Studio' }))
    await act(() => new Promise(requestAnimationFrame))
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveFocus()
  })

  it('names the Filters button with the count of checked suppliers', () => {
    renderCatalogue({ filters: { suppliers: ['alpha-games', 'beta-studio'] } })

    expect(screen.getByRole('button', { name: 'Filters 2 active' })).toBeInTheDocument()
  })

  it('applies a change in the filter dialog at once and keeps it open after Clear suppliers', async () => {
    const user = userEvent.setup()
    renderCatalogue()

    await user.click(screen.getByRole('button', { name: 'Filters' }))
    const dialog = screen.getByRole('dialog', { name: 'Filters' })
    await user.click(within(dialog).getByRole('checkbox', { name: 'Alpha Games' }))

    expect(screen.getAllByText('4 Results')[0]).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Show 4 games' })).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Clear suppliers' }))
    expect(within(dialog).getByRole('checkbox', { name: 'Alpha Games' })).not.toBeChecked()
    expect(dialog).toHaveAttribute('open')

    await user.click(within(dialog).getByRole('button', { name: 'Show 8 games' }))
    expect(dialog).not.toHaveAttribute('open')
  })

  it('sorts at once from the sidebar', async () => {
    const user = userEvent.setup()
    renderCatalogue()

    await user.selectOptions(within(sidebar()).getByRole('combobox', { name: 'Sort' }), 'a-z')

    expect(tileNames().slice(0, 3)).toEqual(['10-bells', 'alpha-9', 'alpha-10'])
    expect(window.location.search).toBe('?sort=a-z')
  })

  it('shows the empty result with Clear all filters, which clears the category and the suppliers', async () => {
    const user = userEvent.setup()
    const catalogue: Catalogue = {
      ...fixtureCatalogue,
      categories: [
        ...fixtureCatalogue.categories,
        { id: 'empty', name: 'Empty', includesEveryGame: false },
      ],
    }
    renderCatalogue({
      catalogue,
      filters: { category: 'empty', suppliers: ['alpha-games'], sort: 'z-a' },
    })

    expect(screen.getByText('No games match these filters.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Games' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
    await act(() => new Promise(requestAnimationFrame))

    expect(tileNames()).toHaveLength(8)
    expect(window.location.search).toBe('?sort=z-a')
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveFocus()
  })

  it('loads one more page, replaces the history entry and moves focus to the first new game', async () => {
    const user = userEvent.setup()
    const catalogue = await getCatalogue('en')
    renderCatalogue({ catalogue })
    const entries = window.history.length

    expect(tileNames()).toHaveLength(20)
    await user.click(screen.getByRole('button', { name: 'Load More' }))

    expect(tileNames()).toHaveLength(40)
    expect(window.location.search).toBe('?shown=40')
    expect(window.history.length).toBe(entries)
    expect(screen.getAllByRole('link', { name: catalogue.games[0]?.name ?? '' })[0]).toBeDefined()
    expect(document.activeElement?.getAttribute('data-game-id')).toBe(tileNames()[20])
    expect(screen.getByRole('status')).toHaveTextContent('40 of 73 games shown')

    await user.click(screen.getByRole('button', { name: 'Load More' }))
    await user.click(screen.getByRole('button', { name: 'Load More' }))

    expect(tileNames()).toHaveLength(73)
    expect(screen.queryByRole('button', { name: 'Load More' })).not.toBeInTheDocument()
  })

  it('opens the details of a game from its tile and writes it to the address', async () => {
    const user = userEvent.setup()
    renderCatalogue()

    const tile = screen.getByRole('link', { name: "King's Luck" })
    expect(tile).toHaveAttribute('aria-haspopup', 'dialog')
    expect(tile).toHaveAttribute('href', '/casino?game=kings-luck')
    await user.click(tile)

    const dialog = screen.getByRole('dialog', { name: "King's Luck" })
    expect(within(dialog).getByText('Beta Studio')).toBeInTheDocument()
    expect(within(dialog).getByText('Hot')).toBeInTheDocument()
    expect(within(dialog).getByText('Table')).toBeInTheDocument()
    expect(window.location.search).toBe('?game=kings-luck')

    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(window.location.search).toBe('')
  })

  it('opens the details of the game in the address', () => {
    renderCatalogue({ openGameId: 'kingdom' })

    expect(screen.getByRole('dialog', { name: 'Kingdom' })).toHaveAttribute('open')
  })

  it('shows the repeat number of a repeated picture and keeps it out of the name', () => {
    renderCatalogue()

    const tile = screen.getByRole('link', { name: "King's Luck (2)" })
    expect(tile).toHaveTextContent('2')
  })

  it('keeps a click with a modifier key for the browser', () => {
    renderCatalogue()
    const tile = screen.getByRole('link', { name: 'Kingdom' })
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })

    tile.dispatchEvent(click)

    expect(click.defaultPrevented).toBe(false)
    expect(screen.queryByRole('dialog', { name: 'Kingdom' })).not.toBeInTheDocument()
  })

  it('writes each text in Finnish', async () => {
    const catalogue = await getCatalogue('fi')
    renderCatalogue({ catalogue, language: 'fi', filters: { suppliers: ['netent', 'red-tiger'] } })

    expect(screen.getByRole('navigation', { name: 'Pelikategoriat' })).toBeInTheDocument()
    expect(screen.getAllByText('41 tulosta')[0]).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tyhjennä pelivalmistajat' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lataa lisää' })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Suodattimet' })).toBeInTheDocument()
  })
})
