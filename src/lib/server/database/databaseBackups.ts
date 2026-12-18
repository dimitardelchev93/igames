import 'server-only'

import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { backup, type DatabaseSync } from 'node:sqlite'

import { ensurePrivateFile } from './privateFile'

/**
 * Consistent copies of the live database, made with the SQLite backup
 * command and never with a file copy. They go to `backups/` in the data
 * folder, and the newest ones stay. The copies are on the same disk: they
 * protect against a bad migration or a damaged file, not against the loss
 * of the server.
 */
export const BACKUP_FOLDER_NAME = 'backups'
const BACKUP_FILE_PATTERN = /^igames-(\d{8}T\d{9}Z)-[a-z0-9-]+\.sqlite$/

export type BackupReason = 'daily' | `before-migration-${number}`

export function backupFolder(dataDirectory: string): string {
  return join(dataDirectory, BACKUP_FOLDER_NAME)
}

/** `20261218T043000123Z`: sortable as text, and free of `:` for each file system. */
function compactTimestamp(time: number): string {
  return new Date(time).toISOString().replace(/[-:.]/g, '')
}

function timeOfCompactTimestamp(stamp: string): number {
  const iso = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}.${stamp.slice(15, 18)}Z`
  return Date.parse(iso)
}

/** The backup files, oldest first. */
export function listBackups(folder: string): readonly string[] {
  if (!existsSync(folder)) {
    return []
  }
  return readdirSync(folder)
    .filter((name) => BACKUP_FILE_PATTERN.test(name))
    .sort()
}

/** The time of the newest backup, or null when there is none. */
export function newestBackupTime(folder: string): number | null {
  const newest = listBackups(folder).at(-1)
  const stamp = newest ? BACKUP_FILE_PATTERN.exec(newest)?.[1] : undefined
  return stamp ? timeOfCompactTimestamp(stamp) : null
}

export async function createDatabaseBackup(
  database: DatabaseSync,
  options: { folder: string; reason: BackupReason; now: number; kept: number },
): Promise<string> {
  mkdirSync(options.folder, { recursive: true, mode: 0o700 })
  const name = `igames-${compactTimestamp(options.now)}-${options.reason}.sqlite`
  const path = join(options.folder, name)
  ensurePrivateFile(path)
  await backup(database, path)
  removeOldBackups(options.folder, options.kept)
  return name
}

export function removeOldBackups(folder: string, kept: number): void {
  const backups = listBackups(folder)
  for (const name of backups.slice(0, Math.max(0, backups.length - kept))) {
    rmSync(join(folder, name), { force: true })
  }
}
