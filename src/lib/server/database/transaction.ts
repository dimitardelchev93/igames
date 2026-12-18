import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

/**
 * Runs `work` in one write transaction: each change is kept, or none is. The
 * work is synchronous, so no other request runs between its statements.
 */
export function runInTransaction<Result>(database: DatabaseSync, work: () => Result): Result {
  database.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    database.exec('COMMIT')
    return result
  } catch (error) {
    if (database.isTransaction) {
      database.exec('ROLLBACK')
    }
    throw error
  }
}
