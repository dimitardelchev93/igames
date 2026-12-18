import 'server-only'

import type { SQLOutputValue } from 'node:sqlite'

/**
 * Typed reads of one column of a result row. A row of an unexpected form is
 * a fault of the program, so it throws: no wrong value goes on silently.
 */
export type DatabaseRow = Readonly<Record<string, SQLOutputValue>>

export function textColumn(row: DatabaseRow, name: string): string {
  const value = row[name]
  if (typeof value !== 'string') {
    throw new TypeError(`Column ${name} is not text.`)
  }
  return value
}

export function integerColumn(row: DatabaseRow, name: string): number {
  const value = row[name]
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`Column ${name} is not an integer.`)
  }
  return value
}

export function nullableIntegerColumn(row: DatabaseRow, name: string): number | null {
  return row[name] === null ? null : integerColumn(row, name)
}
