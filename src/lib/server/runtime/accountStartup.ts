import 'server-only'

import { randomBytes, randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'

import { createAccountService, type AccountService } from '../accounts/accountService'
import { seedDemoAccount } from '../accounts/demoAccountSeed'
import { logAccountsFault, logAccountsLine, logAccountsWarning } from '../accountsLog'
import type { KnownGameIdCheck } from '../catalogue/knownGameIds'
import type { Clock } from '../clock'
import { backupFolder, createDatabaseBackup } from '../database/databaseBackups'
import { migrateDatabase } from '../database/migrations'
import { databasePath, openAccountDatabase } from '../database/accountDatabase'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import { createConcurrencyLimiter } from '../limits/concurrencyLimiter'
import { createRateLimiter } from '../limits/rateLimiter'
import { runAccountMaintenance } from '../maintenance/accountMaintenance'
import { hashPassword } from '../passwords/passwordHash'
import { createSessionService, type SessionService } from '../sessions/sessionService'
import { createSessionTokenCodec } from '../sessions/sessionToken'
import type { AccountSettings, AccountsOffReason } from '../settings/accountSettings'

/**
 * The start of accounts when the settings say "on" and the data folder is
 * usable. Only this module and the modules that it imports load
 * `node:sqlite`; the runtime imports it with a dynamic import after its
 * checks.
 */
export class AccountStartError extends Error {
  constructor(readonly reason: AccountsOffReason) {
    super(`Accounts could not start: ${reason}`)
    this.name = 'AccountStartError'
  }
}

export type StartedAccounts = Readonly<{
  accounts: AccountService
  sessions: SessionService
  stop: () => void
}>

const SESSION_ID_BYTES = 32

function createSessionId(): string {
  return randomBytes(SESSION_ID_BYTES).toString('base64url')
}

async function openAndMigrate(settings: AccountSettings, clock: Clock): Promise<DatabaseSync> {
  let database: DatabaseSync
  try {
    database = openAccountDatabase(databasePath(settings.dataDirectory))
  } catch {
    throw new AccountStartError('data_dir_not_writable')
  }
  try {
    const outcome = await migrateDatabase(database, {
      clock,
      beforeMigration: async (fromVersion) => {
        if (fromVersion > 0) {
          await createDatabaseBackup(database, {
            folder: backupFolder(settings.dataDirectory),
            reason: `before-migration-${fromVersion}`,
            now: clock(),
            kept: ACCOUNT_LIMITS.backupsKept,
          })
        }
      },
    })
    if (outcome.toVersion !== outcome.fromVersion) {
      logAccountsLine(
        `database migrated from version ${outcome.fromVersion} to ${outcome.toVersion}`,
      )
    }
    return database
  } catch {
    database.close()
    throw new AccountStartError('database_failed')
  }
}

export async function startAccountsOn(
  settings: AccountSettings,
  options: { clock: Clock; isKnownGameId: KnownGameIdCheck },
): Promise<StartedAccounts> {
  const { clock, isKnownGameId } = options
  const folder = backupFolder(settings.dataDirectory)
  const database = await openAndMigrate(settings, clock)

  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    const sessions = createSessionService({
      database,
      clock,
      tokens: createSessionTokenCodec(settings.secretKey),
      createSessionId,
    })
    const accounts = createAccountService({
      database,
      clock,
      sessions,
      hashQueue: createConcurrencyLimiter({
        maximumRunning: ACCOUNT_LIMITS.maximumHashesRunning,
        maximumWaiting: ACCOUNT_LIMITS.maximumHashesWaiting,
      }),
      rateLimiters: {
        signInByAddressAndAlias: createRateLimiter({
          limit: ACCOUNT_LIMITS.signInFailuresPerAddressAndAlias,
          windowMs: ACCOUNT_LIMITS.signInWindowMs,
          clock,
        }),
        signInByAddress: createRateLimiter({
          limit: ACCOUNT_LIMITS.signInFailuresPerAddress,
          windowMs: ACCOUNT_LIMITS.signInWindowMs,
          clock,
        }),
        registrationByAddress: createRateLimiter({
          limit: ACCOUNT_LIMITS.registrationsPerAddress,
          windowMs: ACCOUNT_LIMITS.registrationWindowMs,
          clock,
        }),
      },
      isKnownGameId,
      createAccountId: randomUUID,
      unknownAliasHash: await hashPassword(randomBytes(32).toString('base64url')),
    })

    if (settings.demoAccount) {
      const seeded = await seedDemoAccount({
        database,
        demoAccount: settings.demoAccount,
        now: clock(),
        isKnownGameId,
        createAccountId: randomUUID,
      })
      if (seeded === 'alias_taken') {
        logAccountsWarning(
          'demo account: alias_taken; a registered account has the demo alias, so no demo account was made and that account is unchanged',
        )
      } else {
        logAccountsLine(`demo account: ${seeded}`)
      }
    } else {
      logAccountsLine(
        `demo account: not seeded (${settings.demoAccountSkipReason ?? 'demo_settings_absent'})`,
      )
    }

    const maintain = async (): Promise<void> => {
      try {
        await runAccountMaintenance({ database, backupFolder: folder, now: clock() })
      } catch (error) {
        logAccountsFault('maintenance', error)
      }
    }
    await maintain()
    const timer = setInterval(() => void maintain(), ACCOUNT_LIMITS.maintenanceIntervalMs)
    timer.unref()

    return {
      accounts,
      sessions,
      stop: () => {
        clearInterval(timer)
        database.close()
      },
    }
  } catch (error) {
    database.close()
    throw error instanceof AccountStartError ? error : new AccountStartError('start_failed')
  }
}
