import 'server-only'

import { MILLISECONDS_PER_DAY, MILLISECONDS_PER_HOUR, MILLISECONDS_PER_MINUTE } from '../clock'

/**
 * The limits of a public site where each visitor can register. One place
 * holds each number, so the documents, the code and the tests agree.
 */
export const ACCOUNT_LIMITS = Object.freeze({
  maximumRegisteredAccounts: 200,
  sessionLifetimeMs: 7 * MILLISECONDS_PER_DAY,
  maximumSessionsPerAccount: 10,
  inactiveAccountRetentionMs: 30 * MILLISECONDS_PER_DAY,
  signInFailuresPerAddressAndAlias: 5,
  signInFailuresPerAddress: 20,
  signInWindowMs: 10 * MILLISECONDS_PER_MINUTE,
  registrationsPerAddress: 3,
  registrationWindowMs: MILLISECONDS_PER_HOUR,
  maximumHashesRunning: 2,
  maximumHashesWaiting: 8,
  maximumRequestBodyBytes: 4 * 1024,
  maintenanceIntervalMs: MILLISECONDS_PER_HOUR,
  backupIntervalMs: MILLISECONDS_PER_DAY,
  backupsKept: 7,
  hashQueueRetryAfterSeconds: 2,
})
