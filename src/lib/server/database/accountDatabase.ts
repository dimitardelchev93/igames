import 'server-only'

import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { ensurePrivateFile } from './privateFile'

/**
 * This module and the backup module are the only ones that load
 * `node:sqlite`. The start code imports them only when accounts are on, so a
 * server with accounts off never loads the module and never prints its
 * experimental warning.
 */
export const DATABASE_FILE_NAME = 'igames.sqlite'
const BUSY_TIMEOUT_MS = 5000

export function databasePath(dataDirectory: string): string {
  return join(dataDirectory, DATABASE_FILE_NAME)
}

/**
 * Opens the one database file. WAL lets reads run during a write, foreign
 * keys delete the rows of a deleted account, and temporary tables stay in
 * memory, because the container has a small /tmp. The file is private to
 * the server's user.
 */
export function openAccountDatabase(path: string): DatabaseSync {
  ensurePrivateFile(path)
  const database = new DatabaseSync(path, { enableForeignKeyConstraints: true })
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA temp_store = MEMORY;
    PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS};
  `)
  return database
}
