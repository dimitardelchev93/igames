import 'server-only'

import type { AccountService } from '../accounts/accountService'
import { logAccountsLine, logAccountsWarning } from '../accountsLog'
import { isKnownCatalogueGameId, type KnownGameIdCheck } from '../catalogue/knownGameIds'
import { systemClock, type Clock } from '../clock'
import type { SessionService } from '../sessions/sessionService'
import {
  readAccountSettings,
  type AccountsOffReason,
  type CookieMode,
  type SettingsSource,
} from '../settings/accountSettings'

import { findDataDirectoryFault } from './dataDirectory'

/**
 * The state of accounts in this server process: off with its reason, or on
 * with its services. The first caller starts it, and each later caller gets
 * the same promise. The state lives on `globalThis`, because the framework
 * can load this module in more than one bundle (the start hook and the
 * route handlers), and one process must have one database connection.
 *
 * The start never throws: each failure ends as "off" with one log line.
 */
export type AccountRuntime =
  | Readonly<{ state: 'off'; reason: AccountsOffReason }>
  | Readonly<{
      state: 'on'
      publicOrigin: string
      cookieMode: CookieMode
      accounts: AccountService
      sessions: SessionService
    }>

export type AccountRuntimeOptions = Readonly<{
  environment: SettingsSource
  clock: Clock
  isKnownGameId: KnownGameIdCheck
}>

type RuntimeHolder = {
  started: Promise<AccountRuntime> | null
  stop: (() => void) | null
  overrides: Partial<AccountRuntimeOptions>
}

const RUNTIME_KEY = Symbol.for('igames.accountRuntime')

function runtimeHolder(): RuntimeHolder {
  const store = globalThis as typeof globalThis & { [RUNTIME_KEY]?: RuntimeHolder }
  store[RUNTIME_KEY] ??= { started: null, stop: null, overrides: {} }
  return store[RUNTIME_KEY]
}

function off(reason: AccountsOffReason): AccountRuntime {
  if (reason !== 'not_enabled') {
    logAccountsWarning(`accounts off: ${reason}`)
  }
  return { state: 'off', reason }
}

async function startAccountRuntime(holder: RuntimeHolder): Promise<AccountRuntime> {
  const options: AccountRuntimeOptions = {
    environment: process.env,
    clock: systemClock,
    isKnownGameId: isKnownCatalogueGameId,
    ...holder.overrides,
  }
  const settings = readAccountSettings(options.environment)
  if (settings.state === 'off') {
    return off(settings.reason)
  }
  const dataDirectoryFault = findDataDirectoryFault(settings.settings.dataDirectory)
  if (dataDirectoryFault) {
    return off(dataDirectoryFault)
  }
  try {
    const { AccountStartError, startAccountsOn } = await import('./startAccountsOn')
    try {
      const started = await startAccountsOn(settings.settings, options)
      holder.stop = started.stop
      logAccountsLine('accounts on')
      return {
        state: 'on',
        publicOrigin: settings.settings.publicOrigin,
        cookieMode: settings.settings.cookieMode,
        accounts: started.accounts,
        sessions: started.sessions,
      }
    } catch (error) {
      return off(error instanceof AccountStartError ? error.reason : 'start_failed')
    }
  } catch {
    return off('start_failed')
  }
}

/** The accounts of this process, started on the first call. */
export function getAccountRuntime(): Promise<AccountRuntime> {
  const holder = runtimeHolder()
  holder.started ??= startAccountRuntime(holder)
  return holder.started
}

/**
 * Stops the running accounts and sets the options of the next start. Only
 * tests call it, to start again with a temporary folder, a test secret, a
 * fixed clock and a test game list.
 */
export async function resetAccountRuntimeForTests(
  overrides: Partial<AccountRuntimeOptions> = {},
): Promise<void> {
  const holder = runtimeHolder()
  if (holder.started) {
    await holder.started
  }
  holder.stop?.()
  holder.started = null
  holder.stop = null
  holder.overrides = overrides
}
