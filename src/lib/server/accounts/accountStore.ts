import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import type { AccountItemKind, AccountSummary } from '@/features/account/api/contract'

import {
  integerColumn,
  nullableIntegerColumn,
  textColumn,
  type DatabaseRow,
} from '../database/rowValues'
import type { DisplayProfile } from './displayProfiles'

/**
 * The SQL of the accounts table and of the rows that hang on an account.
 * Each function takes the database, so a test can pass a temporary file.
 * Only the server derives an account ID: no function takes it from a request.
 */
export type AccountRecord = Readonly<{
  id: string
  alias: string
  passwordHash: string
  isDemo: boolean
  initials: string
  level: number
  progressPercent: number
  nextRewardFreeSpins: number | null
  createdAt: number
  lastSignInAt: number
}>

export type NewAccount = Readonly<{
  id: string
  alias: string
  passwordHash: string
  isDemo: boolean
  initials: string
  profile: DisplayProfile
  now: number
}>

function toAccountRecord(row: DatabaseRow): AccountRecord {
  return {
    id: textColumn(row, 'id'),
    alias: textColumn(row, 'alias'),
    passwordHash: textColumn(row, 'password_hash'),
    isDemo: integerColumn(row, 'is_demo') === 1,
    initials: textColumn(row, 'initials'),
    level: integerColumn(row, 'level'),
    progressPercent: integerColumn(row, 'progress_percent'),
    nextRewardFreeSpins: nullableIntegerColumn(row, 'next_reward_free_spins'),
    createdAt: integerColumn(row, 'created_at'),
    lastSignInAt: integerColumn(row, 'last_sign_in_at'),
  }
}

const ACCOUNT_COLUMNS = `id, alias, password_hash, is_demo, initials, level, progress_percent,
  next_reward_free_spins, created_at, last_sign_in_at`

export function findAccountByAlias(database: DatabaseSync, alias: string): AccountRecord | null {
  const row = database.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE alias = ?`).get(alias)
  return row ? toAccountRecord(row) : null
}

export function findAccountById(database: DatabaseSync, id: string): AccountRecord | null {
  const row = database.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE id = ?`).get(id)
  return row ? toAccountRecord(row) : null
}

export function hasDemoAccount(database: DatabaseSync): boolean {
  return database.prepare('SELECT 1 FROM accounts WHERE is_demo = 1').get() !== undefined
}

/** The registered accounts, without the seeded demo account. */
export function countRegisteredAccounts(database: DatabaseSync): number {
  const row = database.prepare('SELECT COUNT(*) AS total FROM accounts WHERE is_demo = 0').get()
  return row ? integerColumn(row, 'total') : 0
}

/** Inserts the account and its display items. The caller holds the transaction. */
export function insertAccount(database: DatabaseSync, account: NewAccount): void {
  database
    .prepare(
      `INSERT INTO accounts (${ACCOUNT_COLUMNS})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      account.id,
      account.alias,
      account.passwordHash,
      account.isDemo ? 1 : 0,
      account.initials,
      account.profile.level,
      account.profile.progressPercent,
      account.profile.nextRewardFreeSpins,
      account.now,
      account.now,
    )
  const insertItem = database.prepare(
    'INSERT INTO account_items (account_id, kind, item_id, position) VALUES (?, ?, ?, ?)',
  )
  for (const kind of ['reward', 'notification'] as const) {
    account.profile.items[kind].forEach((itemId, position) => {
      insertItem.run(account.id, kind, itemId, position)
    })
  }
}

export function recordSignIn(database: DatabaseSync, accountId: string, now: number): void {
  database.prepare('UPDATE accounts SET last_sign_in_at = ? WHERE id = ?').run(now, accountId)
}

/** Deletes the account; its sessions, favourites and items go with it (foreign keys). */
export function deleteAccountById(database: DatabaseSync, accountId: string): void {
  database.prepare('DELETE FROM accounts WHERE id = ?').run(accountId)
}

/** Deletes each registered account with no sign-in since `before`. The demo account stays. */
export function deleteInactiveAccounts(database: DatabaseSync, before: number): number {
  const result = database
    .prepare('DELETE FROM accounts WHERE is_demo = 0 AND last_sign_in_at < ?')
    .run(before)
  return Number(result.changes)
}

function countUnreadItems(
  database: DatabaseSync,
  accountId: string,
  kind: AccountItemKind,
): number {
  const row = database
    .prepare(
      'SELECT COUNT(*) AS total FROM account_items WHERE account_id = ? AND kind = ? AND read_at IS NULL',
    )
    .get(accountId, kind)
  return row ? integerColumn(row, 'total') : 0
}

export function summarizeAccount(database: DatabaseSync, account: AccountRecord): AccountSummary {
  return {
    alias: account.alias,
    initials: account.initials,
    level: account.level,
    progressPercent: account.progressPercent,
    nextRewardFreeSpins: account.nextRewardFreeSpins,
    unreadRewards: countUnreadItems(database, account.id, 'reward'),
    unreadNotifications: countUnreadItems(database, account.id, 'notification'),
  }
}
