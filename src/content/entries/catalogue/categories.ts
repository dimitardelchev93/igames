import type { Category } from '@/features/games/types/catalogue'

import type { ContentEntry } from '../../contentEntry'

export type CategoryShared = Omit<Category, 'name'>

export type CategoryText = Pick<Category, 'name'>

/**
 * The category entries of the mock CMS, in the order of the strip. The ID and
 * the rule are the same in each language; the name has one value for each
 * language. The copy "Most played TEST" is the reference copy. The Finnish
 * names are written for the demo and a native speaker has not checked them.
 */
export const categoryEntries: readonly ContentEntry<CategoryShared, CategoryText>[] = [
  {
    shared: { id: 'all', includesEveryGame: true },
    localized: { en: { name: 'All' }, fi: { name: 'Kaikki' } },
  },
  {
    shared: { id: 'recommended', includesEveryGame: false },
    localized: { en: { name: 'Recommended' }, fi: { name: 'Suositellut' } },
  },
  {
    shared: { id: 'most-played', includesEveryGame: false },
    localized: { en: { name: 'Most played TEST' }, fi: { name: 'Pelatuimmat TEST' } },
  },
  {
    shared: { id: 'new-games', includesEveryGame: false },
    localized: { en: { name: 'New games' }, fi: { name: 'Uudet pelit' } },
  },
  {
    shared: { id: 'blackjack', includesEveryGame: false },
    localized: { en: { name: 'Blackjack' }, fi: { name: 'Blackjack' } },
  },
  {
    shared: { id: 'jackpots', includesEveryGame: false },
    localized: { en: { name: 'Jackpots' }, fi: { name: 'Jättipotit' } },
  },
  {
    shared: { id: 'baccarat-table', includesEveryGame: false },
    localized: { en: { name: 'Baccarat Table' }, fi: { name: 'Baccarat-pöytä' } },
  },
  {
    shared: { id: 'blackjack-table', includesEveryGame: false },
    localized: { en: { name: 'Blackjack Table' }, fi: { name: 'Blackjack-pöytä' } },
  },
  {
    shared: { id: 'roulette-table', includesEveryGame: false },
    localized: { en: { name: 'Roulette Table' }, fi: { name: 'Rulettipöytä' } },
  },
  {
    shared: { id: 'roulette', includesEveryGame: false },
    localized: { en: { name: 'Roulette' }, fi: { name: 'Ruletti' } },
  },
  {
    shared: { id: 'weekly-jackpots', includesEveryGame: false },
    localized: { en: { name: 'Weekly jackpots' }, fi: { name: 'Viikon jättipotit' } },
  },
]
