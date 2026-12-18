import 'server-only'

import { isAbsolute } from 'node:path'

import { isAlias } from '../accounts/aliasRule'
import { isPasswordHashText } from '../passwords/passwordHash'

/**
 * The names of the account settings. The server reads them one time, at
 * start, and never prints a value.
 */
export const ACCOUNT_SETTING_NAMES = {
  accounts: 'IGAMES_ACCOUNTS',
  secret: 'AUTH_SECRET',
  dataDirectory: 'IGAMES_DATA_DIR',
  publicOrigin: 'IGAMES_PUBLIC_ORIGIN',
  demoAccountAlias: 'IGAMES_DEMO_ACCOUNT_ALIAS',
  demoAccountPasswordHash: 'IGAMES_DEMO_ACCOUNT_PASSWORD_HASH',
} as const

export const MINIMUM_SECRET_BYTES = 32

/**
 * Why accounts are off. `not_enabled` is the normal state of a server with
 * no setting: it gives no log line. Each other reason is a bad setting or a
 * failed start, and gives one log line with the code and no value.
 */
export type AccountsOffReason =
  | 'not_enabled'
  | 'invalid_switch'
  | 'secret_missing'
  | 'secret_not_base64'
  | 'secret_too_short'
  | 'data_dir_missing'
  | 'data_dir_not_absolute'
  | 'data_dir_not_found'
  | 'data_dir_not_writable'
  | 'origin_missing'
  | 'origin_invalid'
  | 'origin_insecure_http'
  | 'database_failed'
  | 'start_failed'

/**
 * How the session cookie is sent. An https origin uses the `__Host-` prefix
 * and `Secure`. An http loopback origin, for a local run, uses a plain name
 * with no `Secure`, because some browsers keep no `Secure` cookie on
 * http://localhost.
 */
export type CookieMode = 'https' | 'local-http'

export type DemoAccountSettings = Readonly<{
  alias: string
  passwordHash: string
}>

export type DemoAccountSkipReason =
  'demo_settings_absent' | 'demo_alias_invalid' | 'demo_hash_invalid'

export type AccountSettings = Readonly<{
  secretKey: Uint8Array
  dataDirectory: string
  publicOrigin: string
  cookieMode: CookieMode
  demoAccount: DemoAccountSettings | null
  demoAccountSkipReason: DemoAccountSkipReason | null
}>

export type AccountSettingsResult =
  | Readonly<{ state: 'on'; settings: AccountSettings }>
  | Readonly<{ state: 'off'; reason: AccountsOffReason }>

export type SettingsSource = Readonly<Record<string, string | undefined>>

const BASE64_TEXT = /^[A-Za-z0-9+/_-]+={0,2}$/
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

function off(reason: AccountsOffReason): AccountSettingsResult {
  return { state: 'off', reason }
}

function readText(source: SettingsSource, name: string): string | undefined {
  const value = source[name]?.trim()
  return value ? value : undefined
}

type SecretResult = Readonly<{ key: Uint8Array }> | Readonly<{ reason: AccountsOffReason }>

/** The secret is base64 or base64url text of 32 random bytes or more. */
function readSecretKey(text: string | undefined): SecretResult {
  if (text === undefined) {
    return { reason: 'secret_missing' }
  }
  if (!BASE64_TEXT.test(text)) {
    return { reason: 'secret_not_base64' }
  }
  const key = Buffer.from(text, 'base64')
  if (key.byteLength < MINIMUM_SECRET_BYTES) {
    return { reason: 'secret_too_short' }
  }
  return { key: new Uint8Array(key) }
}

type OriginResult =
  Readonly<{ origin: string; cookieMode: CookieMode }> | Readonly<{ reason: AccountsOffReason }>

/**
 * The origin must be a bare origin, with no path, query or user. An https
 * origin is the production form. Plain http is accepted only for a loopback
 * host, so that a local run works and a public http origin never does.
 */
function readPublicOrigin(text: string | undefined): OriginResult {
  if (text === undefined) {
    return { reason: 'origin_missing' }
  }
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return { reason: 'origin_invalid' }
  }
  const bareOrigin = url.origin
  if (bareOrigin === 'null' || text.replace(/\/$/, '') !== bareOrigin) {
    return { reason: 'origin_invalid' }
  }
  if (url.protocol === 'https:') {
    return { origin: bareOrigin, cookieMode: 'https' }
  }
  if (url.protocol === 'http:') {
    return LOOPBACK_HOSTS.has(url.hostname)
      ? { origin: bareOrigin, cookieMode: 'local-http' }
      : { reason: 'origin_insecure_http' }
  }
  return { reason: 'origin_invalid' }
}

type DemoAccountResult = Readonly<{
  demoAccount: DemoAccountSettings | null
  skipReason: DemoAccountSkipReason | null
}>

/** The two seed settings are optional. A bad pair skips the seed and keeps accounts on. */
function readDemoAccount(source: SettingsSource): DemoAccountResult {
  const alias = readText(source, ACCOUNT_SETTING_NAMES.demoAccountAlias)?.toLowerCase()
  const passwordHash = readText(source, ACCOUNT_SETTING_NAMES.demoAccountPasswordHash)
  if (alias === undefined || passwordHash === undefined) {
    return { demoAccount: null, skipReason: 'demo_settings_absent' }
  }
  if (!isAlias(alias)) {
    return { demoAccount: null, skipReason: 'demo_alias_invalid' }
  }
  if (!isPasswordHashText(passwordHash)) {
    return { demoAccount: null, skipReason: 'demo_hash_invalid' }
  }
  return { demoAccount: { alias, passwordHash }, skipReason: null }
}

/**
 * Reads the account settings and decides "on" or "off". It reads no file:
 * the start code checks that the data folder can be written. Absent means
 * off, and each bad value means off with its reason (fail closed).
 */
export function readAccountSettings(source: SettingsSource): AccountSettingsResult {
  const switchValue = readText(source, ACCOUNT_SETTING_NAMES.accounts)
  if (switchValue === undefined || switchValue === 'off') {
    return off('not_enabled')
  }
  if (switchValue !== 'on') {
    return off('invalid_switch')
  }

  const secret = readSecretKey(readText(source, ACCOUNT_SETTING_NAMES.secret))
  if ('reason' in secret) {
    return off(secret.reason)
  }

  const dataDirectory = readText(source, ACCOUNT_SETTING_NAMES.dataDirectory)
  if (dataDirectory === undefined) {
    return off('data_dir_missing')
  }
  if (!isAbsolute(dataDirectory)) {
    return off('data_dir_not_absolute')
  }

  const origin = readPublicOrigin(readText(source, ACCOUNT_SETTING_NAMES.publicOrigin))
  if ('reason' in origin) {
    return off(origin.reason)
  }

  const { demoAccount, skipReason } = readDemoAccount(source)
  return {
    state: 'on',
    settings: {
      secretKey: secret.key,
      dataDirectory,
      publicOrigin: origin.origin,
      cookieMode: origin.cookieMode,
      demoAccount,
      demoAccountSkipReason: skipReason,
    },
  }
}
