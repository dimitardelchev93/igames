import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import { textColumn } from '../database/rowValues'

/**
 * The saved games of an account. The pair (account, game) is the primary
 * key, so a save cannot make a duplicate. Save and remove are two requests,
 * and each one is safe to repeat. Only the game ID is stored, as text.
 */
export function listFavouriteGameIds(database: DatabaseSync, accountId: string): readonly string[] {
  const rows = database
    .prepare(
      'SELECT game_id FROM favourites WHERE account_id = ? ORDER BY created_at DESC, game_id',
    )
    .all(accountId)
  return rows.map((row) => textColumn(row, 'game_id'))
}

export function saveFavouriteGame(
  database: DatabaseSync,
  options: { accountId: string; gameId: string; now: number },
): void {
  database
    .prepare(
      `INSERT INTO favourites (account_id, game_id, created_at) VALUES (?, ?, ?)
       ON CONFLICT (account_id, game_id) DO NOTHING`,
    )
    .run(options.accountId, options.gameId, options.now)
}

export function removeFavouriteGame(
  database: DatabaseSync,
  options: { accountId: string; gameId: string },
): void {
  database
    .prepare('DELETE FROM favourites WHERE account_id = ? AND game_id = ?')
    .run(options.accountId, options.gameId)
}
