import type { Catalogue, Game, Picture } from '@/features/games/types/catalogue'

function fixturePicture(id: string): Picture {
  return {
    id,
    width: 330,
    height: 440,
    variants: [
      { width: 240, src: `/pictures/${id}-240.webp` },
      { width: 330, src: `/pictures/${id}-330.webp` },
    ],
  }
}

function fixtureGame(
  order: number,
  id: string,
  name: string,
  supplierId: string,
  categoryIds: readonly string[],
  publishedAt: string,
  repeat: Game['repeat'] = null,
): Game {
  const pictureId = repeat === null ? id : id.replace(/-\d$/, '')
  return { id, name, supplierId, categoryIds, pictureId, repeat, publishedAt, order }
}

/**
 * A small catalogue with each case of the rules: a number in a name, numbers
 * of two lengths, an apostrophe, a lowercase name, a repeat, equal dates and
 * a supplier that is not in the filter form.
 */
export const fixtureCatalogue: Catalogue = {
  games: [
    fixtureGame(1, 'zeta', 'Zeta', 'alpha-games', ['hot'], '2026-03-01'),
    fixtureGame(2, 'alpha-10', 'Alpha 10', 'beta-studio', [], '2026-05-01'),
    fixtureGame(3, 'alpha-9', 'Alpha 9', 'alpha-games', ['table'], '2026-05-01'),
    fixtureGame(4, 'kings-luck', "King's Luck", 'beta-studio', ['hot', 'table'], '2026-01-15'),
    fixtureGame(5, 'kings-luck-2', "King's Luck (2)", 'beta-studio', [], '2026-06-01', 2),
    fixtureGame(6, 'kingdom', 'Kingdom', 'alpha-games', ['hot'], '2026-02-01'),
    fixtureGame(7, '10-bells', '10 Bells', 'alpha-games', [], '2026-04-01'),
    fixtureGame(8, 'apple-tree', 'apple tree', 'beta-studio', [], '2026-05-01'),
  ],
  suppliers: [
    { id: 'alpha-games', name: 'Alpha Games', inFilterForm: true },
    { id: 'beta-studio', name: 'Beta Studio', inFilterForm: true },
    { id: 'gamma-works', name: 'Gamma Works', inFilterForm: false },
  ],
  categories: [
    { id: 'all', name: 'All', includesEveryGame: true },
    { id: 'hot', name: 'Hot', includesEveryGame: false },
    { id: 'table', name: 'Table', includesEveryGame: false },
  ],
  pictures: Object.fromEntries(
    ['zeta', 'alpha-10', 'alpha-9', 'kings-luck', 'kingdom', '10-bells', 'apple-tree'].map((id) => [
      id,
      fixturePicture(id),
    ]),
  ),
}

export function gameIds(games: readonly Game[]): readonly string[] {
  return games.map(({ id }) => id)
}
