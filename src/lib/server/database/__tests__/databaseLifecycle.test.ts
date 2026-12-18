/**
 * @jest-environment node
 */
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { countRegisteredAccounts } from '../../accounts/accountStore'
import { createDatabaseBackup, listBackups, newestBackupTime } from '../databaseBackups'
import {
  ACCOUNT_MIGRATIONS,
  migrateDatabase,
  readSchemaVersion,
  type Migration,
} from '../migrations'
import { insertTestAccount, openTestDatabase, type TestDatabase } from './testDatabase'
import { MILLISECONDS_PER_DAY } from '@/lib/server/clock'
import { TEST_START_TIME } from '@/lib/server/__tests__/testTime'

const NOW = TEST_START_TIME
let test: TestDatabase

beforeEach(async () => {
  test = await openTestDatabase()
})

afterEach(() => {
  test.close()
})

function tableNames(database: DatabaseSync): string[] {
  return database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((row) => String(row.name))
}

describe('migrateDatabase', () => {
  it('keeps the database and its WAL files private to the server user', () => {
    const files = readdirSync(test.folder).filter((name) => name.startsWith('igames.sqlite'))

    expect(files).toEqual(expect.arrayContaining(['igames.sqlite', 'igames.sqlite-wal']))
    for (const name of files) {
      expect(statSync(join(test.folder, name)).mode & 0o777).toBe(0o600)
    }
  })

  it('creates the schema of version 1 and records it', () => {
    expect(readSchemaVersion(test.database)).toBe(1)
    expect(tableNames(test.database)).toEqual([
      'account_items',
      'accounts',
      'favourites',
      'schema_migrations',
      'sessions',
    ])
  })

  it('does nothing on a second run and calls no backup', async () => {
    const beforeMigration = jest.fn(() => Promise.resolve())

    expect(await migrateDatabase(test.database, { clock: () => NOW, beforeMigration })).toEqual({
      fromVersion: 1,
      toVersion: 1,
    })
    expect(beforeMigration).not.toHaveBeenCalled()
  })

  it('leaves a file of a newer release as it is', async () => {
    test.database
      .prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (2, ?)')
      .run(NOW)

    expect(
      await migrateDatabase(test.database, { clock: () => NOW, beforeMigration: jest.fn() }),
    ).toEqual({
      fromVersion: 2,
      toVersion: 2,
    })
  })

  it('runs the backup first, then applies all or nothing of the pending migrations', async () => {
    const order: string[] = []
    const brokenMigrations: Migration[] = [
      ...ACCOUNT_MIGRATIONS,
      { version: 2, statements: ['CREATE TABLE added_later (id TEXT PRIMARY KEY) STRICT'] },
      { version: 3, statements: ['THIS IS NOT SQL'] },
    ]

    await expect(
      migrateDatabase(test.database, {
        clock: () => NOW,
        migrations: brokenMigrations,
        beforeMigration: (fromVersion) => {
          order.push(`backup from ${fromVersion}`)
          return Promise.resolve()
        },
      }),
    ).rejects.toThrow()

    expect(order).toEqual(['backup from 1'])
    expect(readSchemaVersion(test.database)).toBe(1)
    expect(tableNames(test.database)).not.toContain('added_later')
  })

  it('only adds in each migration of the file', () => {
    const statements = ACCOUNT_MIGRATIONS.flatMap((migration) => migration.statements)

    for (const statement of statements) {
      expect(statement).toMatch(/^\s*CREATE (TABLE|UNIQUE INDEX|INDEX) /)
    }
  })
})

describe('database backups', () => {
  it('makes a consistent copy that opens with the same rows', async () => {
    insertTestAccount(test.database, { id: 'a1', alias: 'backed-up', now: NOW })
    const folder = join(test.folder, 'backups')

    const name = await createDatabaseBackup(test.database, {
      folder,
      reason: 'daily',
      now: NOW,
      kept: 7,
    })
    const copy = new DatabaseSync(join(folder, name), { readOnly: true })

    expect(name).toBe('igames-20261218T090000000Z-daily.sqlite')
    expect(statSync(join(folder, name)).mode & 0o777).toBe(0o600)
    expect(countRegisteredAccounts(copy)).toBe(1)
    copy.close()
    expect(newestBackupTime(folder)).toBe(NOW)
  })

  it('keeps the newest seven and leaves other files alone', async () => {
    const folder = join(test.folder, 'backups')
    for (let day = 0; day < 9; day += 1) {
      await createDatabaseBackup(test.database, {
        folder,
        reason: 'daily',
        now: NOW + day * MILLISECONDS_PER_DAY,
        kept: 7,
      })
    }
    writeFileSync(join(folder, 'notes.txt'), 'not a backup')

    const kept = listBackups(folder)
    expect(kept).toHaveLength(7)
    expect(kept[0]).toBe('igames-20261220T090000000Z-daily.sqlite')
    expect(readdirSync(folder)).toContain('notes.txt')
  })

  it('reads no time from an empty or missing folder', () => {
    expect(newestBackupTime(join(test.folder, 'missing'))).toBeNull()
  })
})
