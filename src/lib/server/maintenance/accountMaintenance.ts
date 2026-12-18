import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import { deleteInactiveAccounts } from '../accounts/accountStore'
import { createDatabaseBackup, newestBackupTime } from '../database/databaseBackups'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import { deleteExpiredSessions } from '../sessions/sessionStore'

export type MaintenanceOutcome = Readonly<{
  deletedAccounts: number
  deletedSessions: number
  backupName: string | null
}>

/**
 * The work of each hour: delete each registered account with no sign-in for
 * 30 days (never the seeded demo account), remove ended sessions, and make
 * the daily backup when the newest one is a day old.
 */
export async function runAccountMaintenance(options: {
  database: DatabaseSync
  backupFolder: string
  now: number
}): Promise<MaintenanceOutcome> {
  const { database, backupFolder, now } = options
  const deletedAccounts = deleteInactiveAccounts(
    database,
    now - ACCOUNT_LIMITS.inactiveAccountRetentionMs,
  )
  const deletedSessions = deleteExpiredSessions(database, now)
  const newestBackup = newestBackupTime(backupFolder)
  const backupIsDue = newestBackup === null || now - newestBackup >= ACCOUNT_LIMITS.backupIntervalMs
  const backupName = backupIsDue
    ? await createDatabaseBackup(database, {
        folder: backupFolder,
        reason: 'daily',
        now,
        kept: ACCOUNT_LIMITS.backupsKept,
      })
    : null
  return { deletedAccounts, deletedSessions, backupName }
}
