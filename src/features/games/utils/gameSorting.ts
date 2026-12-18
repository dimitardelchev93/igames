import type { Game, SortOrder } from '@/features/games/types/catalogue'

const nameParts = /\d+|\D+/g

function nameKey(game: Game): string {
  const baseName = game.repeat === null ? game.name : game.name.replace(/ \(\d+\)$/, '')
  return baseName.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim()
}

function isDigits(part: string): boolean {
  return part.charCodeAt(0) >= 48 && part.charCodeAt(0) <= 57
}

function compareNameKeys(first: string, second: string): number {
  const firstParts = first.match(nameParts) ?? []
  const secondParts = second.match(nameParts) ?? []

  for (let index = 0; index < Math.min(firstParts.length, secondParts.length); index++) {
    const a = firstParts[index] ?? ''
    const b = secondParts[index] ?? ''
    if (a === b) continue
    if (isDigits(a) && isDigits(b)) {
      const byValue = Number(a) - Number(b)
      if (byValue !== 0) return byValue
      return a.length - b.length
    }
    if (isDigits(a) !== isDigits(b)) return isDigits(a) ? -1 : 1
    return a < b ? -1 : 1
  }
  return firstParts.length - secondParts.length
}

/**
 * The A to Z rule, the same on the server, in each browser and in each
 * language, because it uses no locale: case is ignored, an apostrophe is
 * ignored, a number sorts before a letter and numbers compare by value. The
 * base name comes first, then the repeat number, so "Sweet Bonanza (2)" sorts
 * after "Sweet Bonanza" and before "Sweet Bonanza 1000".
 */
export function compareGameNames(first: Game, second: Game): number {
  return (
    compareNameKeys(nameKey(first), nameKey(second)) || (first.repeat ?? 1) - (second.repeat ?? 1)
  )
}

function compareOrder(first: Game, second: Game): number {
  return first.order - second.order
}

const comparators: Readonly<Record<SortOrder, (first: Game, second: Game) => number>> = {
  recommended: compareOrder,
  'a-z': (first, second) => compareGameNames(first, second) || compareOrder(first, second),
  'z-a': (first, second) => compareGameNames(second, first) || compareOrder(first, second),
  newest: (first, second) =>
    (first.publishedAt < second.publishedAt
      ? 1
      : first.publishedAt > second.publishedAt
        ? -1
        : 0) || compareOrder(first, second),
}

/**
 * A new list in the chosen order. Equal keys keep the Recommended order, so
 * the result is stable.
 */
export function sortGames(games: readonly Game[], sort: SortOrder): readonly Game[] {
  return [...games].sort(comparators[sort])
}
