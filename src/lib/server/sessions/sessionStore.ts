import 'server-only'

import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'

/**
 * The server-side session list. It keeps the SHA-256 of each session ID, not
 * the ID, so a copy of the file cannot be used as a session. A token is valid
 * only while its row is here: sign-out and account deletion remove the row
 * and stop the token before its end time.
 */
export function hashSessionId(sessionId: string): string {
  return createHash('sha256').update(sessionId).digest('hex')
}

export function insertSession(
  database: DatabaseSync,
  options: { sessionId: string; accountId: string; now: number; expiresAt: number },
): void {
  database
    .prepare(
      'INSERT INTO sessions (id_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    )
    .run(hashSessionId(options.sessionId), options.accountId, options.now, options.expiresAt)
}

/** True when the session is in the list, belongs to the account and has not ended. */
export function isActiveSession(
  database: DatabaseSync,
  options: { sessionId: string; accountId: string; now: number },
): boolean {
  const row = database
    .prepare('SELECT 1 FROM sessions WHERE id_hash = ? AND account_id = ? AND expires_at > ?')
    .get(hashSessionId(options.sessionId), options.accountId, options.now)
  return row !== undefined
}

export function deleteSession(database: DatabaseSync, sessionId: string): void {
  database.prepare('DELETE FROM sessions WHERE id_hash = ?').run(hashSessionId(sessionId))
}

/** Keeps the newest `kept` sessions of an account and removes the older ones. */
export function trimAccountSessions(
  database: DatabaseSync,
  options: { accountId: string; kept: number },
): void {
  database
    .prepare(
      `DELETE FROM sessions WHERE account_id = ? AND id_hash NOT IN (
         SELECT id_hash FROM sessions WHERE account_id = ?
         ORDER BY created_at DESC, id_hash LIMIT ?
       )`,
    )
    .run(options.accountId, options.accountId, options.kept)
}

export function deleteExpiredSessions(database: DatabaseSync, now: number): number {
  const result = database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
  return Number(result.changes)
}
