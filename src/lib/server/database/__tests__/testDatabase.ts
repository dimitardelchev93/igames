import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'

import { NEW_ACCOUNT_PROFILE } from '../../accounts/displayProfiles'
import { insertAccount } from '../../accounts/accountStore'
import { migrateDatabase } from '../migrations'
import { databasePath, openAccountDatabase } from '../openAccountDatabase'

/** A migrated database in a new temporary folder, for one test. */
export type TestDatabase = Readonly<{
  database: DatabaseSync
  folder: string
  close: () => void
}>

export async function openTestDatabase(): Promise<TestDatabase> {
  const folder = mkdtempSync(join(tmpdir(), 'igames-database-test-'))
  const database = openAccountDatabase(databasePath(folder))
  await migrateDatabase(database, { clock: () => 0, beforeMigration: () => Promise.resolve() })
  return {
    database,
    folder,
    close: () => {
      if (database.isOpen) {
        database.close()
      }
      rmSync(folder, { recursive: true, force: true })
    },
  }
}

/** Inserts a registered account with a placeholder hash; no password is checked in these tests. */
export function insertTestAccount(
  database: DatabaseSync,
  options: { id: string; alias: string; now: number; isDemo?: boolean },
): void {
  insertAccount(database, {
    id: options.id,
    alias: options.alias,
    passwordHash: 'placeholder-hash-for-tests',
    isDemo: options.isDemo ?? false,
    initials: 'TT',
    profile: NEW_ACCOUNT_PROFILE,
    now: options.now,
  })
}
