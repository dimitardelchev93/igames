import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import type { Clock } from '../clock'
import { nullableIntegerColumn } from './rowValues'
import { runInTransaction } from './transaction'

/**
 * The schema history. A migration only adds: a new table, an index, or a new
 * column with a default. So the previous release can still open a newer
 * file, and the automatic rollback of a release stays safe. A migration that
 * is in the file is never changed; a change is a new migration.
 */
export type Migration = Readonly<{
  version: number
  statements: readonly string[]
}>

export const ACCOUNT_MIGRATIONS: readonly Migration[] = Object.freeze([
  {
    version: 1,
    statements: [
      `CREATE TABLE accounts (
        id TEXT PRIMARY KEY,
        alias TEXT NOT NULL UNIQUE CHECK (length(alias) BETWEEN 3 AND 20),
        password_hash TEXT NOT NULL,
        is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
        initials TEXT NOT NULL,
        level INTEGER NOT NULL CHECK (level >= 0),
        progress_percent INTEGER NOT NULL CHECK (progress_percent BETWEEN 0 AND 100),
        next_reward_free_spins INTEGER CHECK (next_reward_free_spins IS NULL OR next_reward_free_spins > 0),
        created_at INTEGER NOT NULL,
        last_sign_in_at INTEGER NOT NULL
      ) STRICT`,
      'CREATE UNIQUE INDEX accounts_one_demo ON accounts (is_demo) WHERE is_demo = 1',
      'CREATE INDEX accounts_last_sign_in ON accounts (last_sign_in_at)',
      `CREATE TABLE sessions (
        id_hash TEXT PRIMARY KEY,
        account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      ) STRICT`,
      'CREATE INDEX sessions_account ON sessions (account_id)',
      'CREATE INDEX sessions_expiry ON sessions (expires_at)',
      `CREATE TABLE favourites (
        account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        game_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (account_id, game_id)
      ) STRICT, WITHOUT ROWID`,
      `CREATE TABLE account_items (
        account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('reward', 'notification')),
        item_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        read_at INTEGER,
        PRIMARY KEY (account_id, kind, item_id)
      ) STRICT, WITHOUT ROWID`,
    ],
  },
])

const VERSION_TABLE = `CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
) STRICT`

/** The highest version in the file, or 0 for a new file. */
export function readSchemaVersion(database: DatabaseSync): number {
  database.exec(VERSION_TABLE)
  const row = database.prepare('SELECT MAX(version) AS version FROM schema_migrations').get()
  return (row && nullableIntegerColumn(row, 'version')) ?? 0
}

export function pendingMigrations(
  database: DatabaseSync,
  migrations: readonly Migration[] = ACCOUNT_MIGRATIONS,
): readonly Migration[] {
  const currentVersion = readSchemaVersion(database)
  return migrations.filter((migration) => migration.version > currentVersion)
}

export type MigrationOutcome = Readonly<{
  fromVersion: number
  toVersion: number
}>

/**
 * Applies each pending migration in one transaction with its version rows.
 * A file of a newer release (a higher version) is left as it is, because
 * each migration only adds. `beforeMigration` runs first, for the backup.
 */
export async function migrateDatabase(
  database: DatabaseSync,
  options: {
    clock: Clock
    beforeMigration: (fromVersion: number) => Promise<void>
    migrations?: readonly Migration[]
  },
): Promise<MigrationOutcome> {
  const fromVersion = readSchemaVersion(database)
  const pending = pendingMigrations(database, options.migrations)
  const lastPending = pending.at(-1)
  if (!lastPending) {
    return { fromVersion, toVersion: fromVersion }
  }
  await options.beforeMigration(fromVersion)
  runInTransaction(database, () => {
    const recordVersion = database.prepare(
      'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
    )
    for (const migration of pending) {
      for (const statement of migration.statements) {
        database.exec(statement)
      }
      recordVersion.run(migration.version, options.clock())
    }
  })
  return { fromVersion, toVersion: lastPending.version }
}
