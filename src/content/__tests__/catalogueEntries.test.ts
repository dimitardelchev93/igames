/** @jest-environment node */
import { checkCatalogueRelations, findCatalogueProblems } from '../checkCatalogueRelations'
import type { CatalogueEntries } from '../checkCatalogueRelations'
import { categoryEntries } from '../entries/catalogue/categories'
import { gameEntries } from '../entries/catalogue/games'
import { pictureEntries } from '../entries/catalogue/pictures'
import { supplierEntries } from '../entries/catalogue/suppliers'

const entries: CatalogueEntries = {
  games: gameEntries,
  suppliers: supplierEntries,
  categories: categoryEntries,
  pictures: pictureEntries,
}

const referenceTiles: readonly (readonly [string, string])[] = [
  ['24 Hour Grand Prix', 'red-tiger'],
  ['10 001 Nights', 'red-tiger'],
  ['Arcade Bomb', 'red-tiger'],
  ['Blue Diamond', 'red-tiger'],
  ['Cash Volt', 'red-tiger'],
  ['Reactoonz', 'play-n-go'],
  ['Sweet Bonanza', 'pragmatic-play'],
  ['Sweet Bonanza 1000', 'pragmatic-play'],
  ['Sugar Rush 1000', 'pragmatic-play'],
  ['Moon Princess', 'play-n-go'],
  ['Bombuster', 'red-tiger'],
  ['Lucky Valentine', 'red-tiger'],
  ['Masquerade', 'red-tiger'],
  ['Lucky Fridays', 'red-tiger'],
  ['Golden Lotus', 'red-tiger'],
  ['Rainbow Jackpots', 'red-tiger'],
  ["King's Jackpots", 'one-game'],
  ['Rainbow Jackpots Power Lines', 'red-tiger'],
  ['Esqueleto Mariachi', 'red-tiger'],
  ["Dragon's Luck Deluxe", 'red-tiger'],
]

function withGame(index: number, change: Partial<(typeof gameEntries)[number]>): CatalogueEntries {
  return {
    ...entries,
    games: gameEntries.map((game, at) => (at === index ? { ...game, ...change } : game)),
  }
}

describe('the catalogue entries', () => {
  it('hold 73 games with unique IDs and unique names', () => {
    expect(gameEntries).toHaveLength(73)
    expect(new Set(gameEntries.map(({ id }) => id)).size).toBe(73)
    expect(new Set(gameEntries.map(({ name }) => name)).size).toBe(73)
  })

  it('start with the 20 tiles of the reference, in order, with their suppliers', () => {
    expect(gameEntries.slice(0, 20).map(({ name, supplierId }) => [name, supplierId])).toEqual(
      referenceTiles,
    )
  })

  it('hold the hidden tile of the reference as record 21', () => {
    expect(gameEntries[20]).toMatchObject({
      id: 'golden-tsar',
      name: 'Golden Tsar',
      supplierId: 'red-tiger',
      repeat: null,
      order: 21,
    })
  })

  it('repeat each of the 21 pictures as numbers 2 and 3, and ten of them as number 4', () => {
    const firsts = gameEntries.filter(({ repeat }) => repeat === null)
    const repeats = gameEntries.slice(21)

    expect(firsts).toEqual(gameEntries.slice(0, 21))
    expect(repeats.every(({ repeat }) => repeat === 2 || repeat === 3 || repeat === 4)).toBe(true)
    expect(repeats.filter(({ repeat }) => repeat === 2)).toHaveLength(21)
    expect(repeats.filter(({ repeat }) => repeat === 3)).toHaveLength(21)
    expect(repeats.filter(({ repeat }) => repeat === 4)).toHaveLength(10)
    for (const game of repeats) {
      const first = firsts.find(({ pictureId }) => pictureId === game.pictureId)
      expect(first).toBeDefined()
      expect(game.name).toBe(`${first?.name} (${game.repeat})`)
    }
  })

  it('name a repeat with its number in brackets', () => {
    expect(gameEntries.find(({ id }) => id === 'sweet-bonanza-1000-2')?.name).toBe(
      'Sweet Bonanza 1000 (2)',
    )
  })

  it('hold the 17 suppliers of the filter form in list order, then the maker with no row', () => {
    expect(supplierEntries.map(({ name, inFilterForm }) => [name, inFilterForm])).toEqual([
      ['3 Oaks Gaming', true],
      ['Big Time Gaming', true],
      ['Evolution Gaming', true],
      ['Habanero', true],
      ['NetEnt', true],
      ['Nolimit City', true],
      ['One Game', true],
      ["Play'n Go", true],
      ['Playtech', true],
      ['Pragmatic Play', true],
      ['Quickspin', true],
      ['Red Tiger', true],
      ['Relax Gaming', true],
      ['Slotmill', true],
      ['Spinomenal', true],
      ['Spribe', true],
      ['Tom Horn', true],
      ['Novomatic', false],
    ])
  })

  it('give each supplier of the filter form at least one game, and the maker with no row none', () => {
    const mismatches = supplierEntries.filter(
      (supplier) =>
        supplier.inFilterForm !== gameEntries.some(({ supplierId }) => supplierId === supplier.id),
    )

    expect(mismatches).toEqual([])
  })

  it('hold the 11 categories in the order of the strip, with a name in each language', () => {
    expect(categoryEntries.map(({ shared, localized }) => [shared.id, localized.en.name])).toEqual([
      ['all', 'All'],
      ['recommended', 'Recommended'],
      ['most-played', 'Most played TEST'],
      ['new-games', 'New games'],
      ['blackjack', 'Blackjack'],
      ['jackpots', 'Jackpots'],
      ['baccarat-table', 'Baccarat Table'],
      ['blackjack-table', 'Blackjack Table'],
      ['roulette-table', 'Roulette Table'],
      ['roulette', 'Roulette'],
      ['weekly-jackpots', 'Weekly jackpots'],
    ])
    for (const { localized } of categoryEntries) expect(localized.fi.name).not.toBe('')
  })

  it('select each game with All only, and at least four games with each other category', () => {
    expect(categoryEntries.filter(({ shared }) => shared.includesEveryGame)).toHaveLength(1)
    expect(categoryEntries[0]?.shared.includesEveryGame).toBe(true)
    for (const { shared } of categoryEntries.slice(1)) {
      const count = gameEntries.filter(({ categoryIds }) => categoryIds.includes(shared.id)).length
      expect(count).toBeGreaterThanOrEqual(4)
    }
  })

  it('put the ten newest demo dates in New games', () => {
    const newest = [...gameEntries]
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.order - b.order)
      .slice(0, 10)
      .map(({ id }) => id)
    const expected = [
      'sugar-rush-1000-4',
      '10-001-nights-3',
      'dragons-luck-deluxe-3',
      'kings-jackpots-3',
      'cash-volt-2',
      'kings-jackpots-2',
      'kings-jackpots',
      'sweet-bonanza-1000',
      'rainbow-jackpots-power-lines-4',
      'rainbow-jackpots-power-lines-3',
    ]

    expect(newest).toEqual(expected)
    expect(
      gameEntries
        .filter(({ categoryIds }) => categoryIds.includes('new-games'))
        .map(({ id }) => id),
    ).toEqual([...expected].sort((a, b) => order(a) - order(b)))
  })

  it('use a real date of 2026 for each game', () => {
    for (const { publishedAt } of gameEntries) {
      expect(publishedAt).toMatch(/^2026-\d{2}-\d{2}$/)
      expect(new Date(`${publishedAt}T00:00:00Z`).toISOString().slice(0, 10)).toBe(publishedAt)
    }
  })

  it('have no broken relation', () => {
    expect(findCatalogueProblems(entries)).toEqual([])
  })
})

function order(id: string): number {
  return gameEntries.find((game) => game.id === id)?.order ?? 0
}

describe('the relation check at the boundary', () => {
  it('finds a link to an unknown supplier', () => {
    expect(findCatalogueProblems(withGame(0, { supplierId: 'no-such-maker' }))).toContain(
      'The game "24-hour-grand-prix" links to the unknown supplier "no-such-maker".',
    )
  })

  it('finds a link to an unknown category', () => {
    expect(findCatalogueProblems(withGame(0, { categoryIds: ['no-such-list'] }))).toContain(
      'The game "24-hour-grand-prix" links to the unknown category "no-such-list".',
    )
  })

  it('finds a link to an unknown picture', () => {
    expect(findCatalogueProblems(withGame(0, { pictureId: 'no-such-picture' }))).toContain(
      'The game "24-hour-grand-prix" links to the unknown picture "no-such-picture".',
    )
  })

  it('finds a repeat without its first record', () => {
    const problems = findCatalogueProblems({
      ...entries,
      games: gameEntries.filter(({ id }) => id !== 'masquerade'),
    })

    expect(problems).toContain('The repeat "masquerade-2" has no first record.')
  })

  it('finds a repeat that does not carry the name of its first record', () => {
    const index = gameEntries.findIndex(({ id }) => id === 'masquerade-2')
    expect(findCatalogueProblems(withGame(index, { name: 'Masquerade 2' }))).toContain(
      'The repeat "masquerade-2" does not carry the ID and name of its first record.',
    )
  })

  it('finds a supplier of the filter form with no game', () => {
    const problems = findCatalogueProblems({
      ...entries,
      suppliers: [...supplierEntries, { id: 'new-maker', name: 'New Maker', inFilterForm: true }],
    })

    expect(problems).toEqual(['The supplier "new-maker" has a filter row and no game.'])
  })

  it('finds a repeated ID and an ID that is not a slug', () => {
    expect(findCatalogueProblems(withGame(1, { id: '24-hour-grand-prix' }))).toContain(
      'The game ID "24-hour-grand-prix" is repeated.',
    )
    expect(findCatalogueProblems(withGame(1, { id: '10 001 Nights' }))).toContain(
      'The game ID "10 001 Nights" is not a slug.',
    )
  })

  it('stops the read with each problem in the message', () => {
    expect(() => checkCatalogueRelations(withGame(0, { supplierId: 'no-such-maker' }))).toThrow(
      /broken:\nThe game "24-hour-grand-prix" links to the unknown supplier/,
    )
    expect(checkCatalogueRelations(entries)).toBe(entries)
  })
})
