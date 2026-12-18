import { fixtureCatalogue, gameIds } from '@/features/games/fixtures/catalogueFixtures'
import type { Game } from '@/features/games/types/catalogue'

import { compareGameNames, sortGames } from '../gameSorting'

const games = fixtureCatalogue.games

function named(name: string, repeat: Game['repeat'] = null): Game {
  return { ...games[0]!, name, repeat }
}

describe('sortGames', () => {
  it('keeps the Recommended order', () => {
    expect(gameIds(sortGames([...games].reverse(), 'recommended'))).toEqual([
      'zeta',
      'alpha-10',
      'alpha-9',
      'kings-luck',
      'kings-luck-2',
      'kingdom',
      '10-bells',
      'apple-tree',
    ])
  })

  it('sorts A to Z with numbers first, numbers by value, no case and no apostrophe', () => {
    expect(gameIds(sortGames(games, 'a-z'))).toEqual([
      '10-bells',
      'alpha-9',
      'alpha-10',
      'apple-tree',
      'kingdom',
      'kings-luck',
      'kings-luck-2',
      'zeta',
    ])
  })

  it('sorts Z to A as the reverse of A to Z', () => {
    expect(gameIds(sortGames(games, 'z-a'))).toEqual([
      'zeta',
      'kings-luck-2',
      'kings-luck',
      'kingdom',
      'apple-tree',
      'alpha-10',
      'alpha-9',
      '10-bells',
    ])
  })

  it('sorts Newest by date, and equal dates keep the Recommended order', () => {
    expect(gameIds(sortGames(games, 'newest'))).toEqual([
      'kings-luck-2',
      'alpha-10',
      'alpha-9',
      'apple-tree',
      '10-bells',
      'zeta',
      'kingdom',
      'kings-luck',
    ])
  })

  it('does not change the list that it gets', () => {
    const before = gameIds(games)
    sortGames(games, 'z-a')
    expect(gameIds(games)).toEqual(before)
  })

  it('keeps the Recommended order for equal names', () => {
    const twins = [
      { ...named('Twin'), id: 'twin-b', order: 2 },
      { ...named('Twin'), id: 'twin-a', order: 1 },
    ]
    expect(gameIds(sortGames(twins, 'a-z'))).toEqual(['twin-a', 'twin-b'])
    expect(gameIds(sortGames(twins, 'z-a'))).toEqual(['twin-a', 'twin-b'])
  })
})

describe('compareGameNames', () => {
  it.each([
    ['10 001 Nights', '24 Hour Grand Prix'],
    ['24 Hour Grand Prix', 'Arcade Bomb'],
    ["King's Jackpots", 'Kings Wild'],
    ['Sweet Bonanza', 'Sweet Bonanza 1000'],
    ['Sugar Rush 9', 'Sugar Rush 1000'],
    ['arcade', 'Bomb'],
  ])('puts %s before %s', (first, second) => {
    expect(compareGameNames(named(first), named(second))).toBeLessThan(0)
    expect(compareGameNames(named(second), named(first))).toBeGreaterThan(0)
  })

  it('puts a repeat after its base name and before a longer name', () => {
    const base = named('Sweet Bonanza')
    const repeat = named('Sweet Bonanza (2)', 2)
    const third = named('Sweet Bonanza (3)', 3)
    const longer = named('Sweet Bonanza 1000')

    expect(compareGameNames(base, repeat)).toBeLessThan(0)
    expect(compareGameNames(repeat, third)).toBeLessThan(0)
    expect(compareGameNames(third, longer)).toBeLessThan(0)
  })

  it('treats names that differ only in case and apostrophe as equal', () => {
    expect(compareGameNames(named("KING'S LUCK"), named('kings luck'))).toBe(0)
  })
})
