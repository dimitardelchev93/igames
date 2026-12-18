import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import type { AccountItem, AccountItemKind } from '@/features/account/api/contract'

import { nullableIntegerColumn, textColumn } from '../database/rowValues'

/** The rewards and notifications of an account, with their read marks. */
export function listAccountItems(
  database: DatabaseSync,
  accountId: string,
  kind: AccountItemKind,
): readonly AccountItem[] {
  const rows = database
    .prepare(
      `SELECT item_id, read_at FROM account_items
       WHERE account_id = ? AND kind = ? ORDER BY position, item_id`,
    )
    .all(accountId, kind)
  return rows.map((row) => ({
    id: textColumn(row, 'item_id'),
    read: nullableIntegerColumn(row, 'read_at') !== null,
  }))
}

/**
 * Sets the read mark of one item of this account. The first time is kept, so
 * the request is safe to repeat. False means that the account has no such
 * item, which includes an item of another account.
 */
export function markAccountItemRead(
  database: DatabaseSync,
  options: { accountId: string; kind: AccountItemKind; itemId: string; now: number },
): boolean {
  const result = database
    .prepare(
      `UPDATE account_items SET read_at = COALESCE(read_at, ?)
       WHERE account_id = ? AND kind = ? AND item_id = ?`,
    )
    .run(options.now, options.accountId, options.kind, options.itemId)
  return Number(result.changes) > 0
}
