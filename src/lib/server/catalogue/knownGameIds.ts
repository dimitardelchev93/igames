import 'server-only'

import { getGameIds } from '@/content/catalogueLoader'

/**
 * The one connection between the accounts and the catalogue data. The
 * catalogue owns the game IDs: a favourite is saved only for an ID that it
 * holds, and no ID is accepted by its form alone. Tests pass their own check
 * with a test list.
 */
export type KnownGameIdCheck = (gameId: string) => Promise<boolean>

const MAXIMUM_GAME_ID_LENGTH = 100

/**
 * A size limit for the address part, before any lookup. It is an input
 * guard, not a game ID rule: the catalogue decides if an ID exists.
 */
export function isGameIdOfAcceptableSize(text: string): boolean {
  return text.length > 0 && text.length <= MAXIMUM_GAME_ID_LENGTH
}

export const isKnownCatalogueGameId: KnownGameIdCheck = async (gameId) =>
  isGameIdOfAcceptableSize(gameId) && (await getGameIds()).has(gameId)
