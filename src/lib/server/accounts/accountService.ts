import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import type { AccountItem, AccountItemKind, AccountSummary } from '@/features/account/api/contract'

import type { KnownGameIdCheck } from '../catalogue/knownGameIds'
import type { Clock } from '../clock'
import { runInTransaction } from '../database/transaction'
import { ACCOUNT_LIMITS } from '../limits/accountLimits'
import type { ConcurrencyLimiter } from '../limits/concurrencyLimiter'
import type { RateLimiter } from '../limits/rateLimiter'
import { hashPassword, verifyPassword } from '../passwords/passwordHash'
import type {
  AuthenticatedSession,
  IssuedSession,
  SessionService,
} from '../sessions/sessionService'
import { listAccountItems, markAccountItemRead } from './accountItemStore'
import {
  countRegisteredAccounts,
  deleteAccountById,
  findAccountByAlias,
  findAccountById,
  insertAccount,
  recordSignIn,
  summarizeAccount,
  type AccountRecord,
} from './accountStore'
import { initialsFromAlias } from './aliasRule'
import { NEW_ACCOUNT_PROFILE } from './displayProfiles'
import { listFavouriteGameIds, removeFavouriteGame, saveFavouriteGame } from './favouriteStore'

/**
 * The account actions, with no HTTP in them: each one returns a typed outcome
 * and the endpoint turns it into an answer. The input is already checked for
 * its form; the alias is in lower case.
 */
export type AccountRateLimiters = Readonly<{
  signInByAddressAndAlias: RateLimiter
  signInByAddress: RateLimiter
  registrationByAddress: RateLimiter
}>

export type AccountServiceDependencies = Readonly<{
  database: DatabaseSync
  clock: Clock
  sessions: SessionService
  hashQueue: ConcurrencyLimiter
  rateLimiters: AccountRateLimiters
  isKnownGameId: KnownGameIdCheck
  createAccountId: () => string
  /** A hash of a random password with the same cost, for an unknown alias. */
  unknownAliasHash: string
}>

type RateLimited = Readonly<{ kind: 'rate_limited'; retryAfterSeconds: number }>
type ServerBusy = Readonly<{ kind: 'server_busy' }>
/**
 * A password check that did not run: too many attempts, or a full hash queue.
 */
export type HeldBackOutcome = RateLimited | ServerBusy
type SignedIn = Readonly<{ account: AccountSummary; session: IssuedSession }>

export type RegisterOutcome =
  | (SignedIn & Readonly<{ kind: 'created' }>)
  | RateLimited
  | ServerBusy
  | Readonly<{ kind: 'registration_closed' | 'alias_taken' }>

export type SignInOutcome =
  | (SignedIn & Readonly<{ kind: 'signed_in' }>)
  | RateLimited
  | ServerBusy
  | Readonly<{ kind: 'invalid_credentials' }>

export type DeleteAccountOutcome =
  | RateLimited
  | ServerBusy
  | Readonly<{ kind: 'deleted' }>
  | Readonly<{ kind: 'invalid_credentials' | 'demo_account_protected' }>

export type SaveFavouriteOutcome = Readonly<{ kind: 'saved' | 'unknown_game' }>

export type MarkReadOutcome = Readonly<{ kind: 'marked' | 'not_found' }>

export type CredentialsInput = Readonly<{
  alias: string
  password: string
  clientAddress: string
}>

export type AccountService = ReturnType<typeof createAccountService>

export function createAccountService(dependencies: AccountServiceDependencies) {
  const { database, clock, sessions, hashQueue, rateLimiters } = dependencies

  function signInKeys(clientAddress: string, alias: string) {
    return { byAddress: clientAddress, byAddressAndAlias: `${clientAddress}|${alias}` }
  }

  /**
   * Takes one try from each of the two sign-in limits before the password
   * check, in one synchronous step, so parallel requests cannot all pass the
   * check before a failure is recorded. Returns the first refusal, or a
   * release for a try that turns out not to be a failure.
   */
  function takeSignInTry(
    clientAddress: string,
    alias: string,
  ): RateLimited | Readonly<{ kind: 'taken'; release: () => void }> {
    const keys = signInKeys(clientAddress, alias)
    const byAddressAndAlias = rateLimiters.signInByAddressAndAlias.take(keys.byAddressAndAlias)
    if (!byAddressAndAlias.allowed) {
      return { kind: 'rate_limited', retryAfterSeconds: byAddressAndAlias.retryAfterSeconds }
    }
    const byAddress = rateLimiters.signInByAddress.take(keys.byAddress)
    if (!byAddress.allowed) {
      byAddressAndAlias.release()
      return { kind: 'rate_limited', retryAfterSeconds: byAddress.retryAfterSeconds }
    }
    return {
      kind: 'taken',
      release: () => {
        byAddressAndAlias.release()
        byAddress.release()
      },
    }
  }

  /**
   * Checks a password with equal work for a known and an unknown alias: an
   * unknown alias is checked against a hash of the same cost, so the time of
   * the answer does not tell whether the alias exists.
   */
  async function checkPassword(
    account: AccountRecord | null,
    password: string,
  ): Promise<'match' | 'no_match' | 'busy'> {
    const storedHash = account?.passwordHash ?? dependencies.unknownAliasHash
    const result = await hashQueue.run(() => verifyPassword(password, storedHash))
    if (!result.accepted) {
      return 'busy'
    }
    return result.value && account !== null ? 'match' : 'no_match'
  }

  async function signedIn(account: AccountRecord): Promise<SignedIn> {
    return {
      account: summarizeAccount(database, account),
      session: await sessions.issue(account.id),
    }
  }

  async function register(input: CredentialsInput): Promise<RegisterOutcome> {
    const decision = rateLimiters.registrationByAddress.check(input.clientAddress)
    if (!decision.allowed) {
      return { kind: 'rate_limited', retryAfterSeconds: decision.retryAfterSeconds }
    }
    rateLimiters.registrationByAddress.record(input.clientAddress)

    if (countRegisteredAccounts(database) >= ACCOUNT_LIMITS.maximumRegisteredAccounts) {
      return { kind: 'registration_closed' }
    }
    if (findAccountByAlias(database, input.alias)) {
      return { kind: 'alias_taken' }
    }
    const hashed = await hashQueue.run(() => hashPassword(input.password))
    if (!hashed.accepted) {
      return { kind: 'server_busy' }
    }

    /**
     * The hash waited in the queue, so the two checks run again inside the
     * transaction: a parallel registration can have taken the alias or the
     * last free place in the meantime.
     */
    const accountId = dependencies.createAccountId()
    const outcome = runInTransaction(
      database,
      (): 'created' | 'alias_taken' | 'registration_closed' => {
        if (countRegisteredAccounts(database) >= ACCOUNT_LIMITS.maximumRegisteredAccounts) {
          return 'registration_closed'
        }
        if (findAccountByAlias(database, input.alias)) {
          return 'alias_taken'
        }
        insertAccount(database, {
          id: accountId,
          alias: input.alias,
          passwordHash: hashed.value,
          isDemo: false,
          initials: initialsFromAlias(input.alias),
          profile: NEW_ACCOUNT_PROFILE,
          now: clock(),
        })
        return 'created'
      },
    )
    if (outcome !== 'created') {
      return { kind: outcome }
    }
    const account = findAccountById(database, accountId)
    if (!account) {
      throw new Error('The new account is not in the database.')
    }
    return { kind: 'created', ...(await signedIn(account)) }
  }

  async function signIn(input: CredentialsInput): Promise<SignInOutcome> {
    const signInTry = takeSignInTry(input.clientAddress, input.alias)
    if (signInTry.kind === 'rate_limited') {
      return signInTry
    }
    const account = findAccountByAlias(database, input.alias)
    const check = await checkPassword(account, input.password)
    if (check === 'busy') {
      signInTry.release()
      return { kind: 'server_busy' }
    }
    if (check === 'no_match' || !account) {
      return { kind: 'invalid_credentials' }
    }
    signInTry.release()
    rateLimiters.signInByAddressAndAlias.clear(
      signInKeys(input.clientAddress, input.alias).byAddressAndAlias,
    )
    recordSignIn(database, account.id, clock())
    return { kind: 'signed_in', ...(await signedIn(account)) }
  }

  /**
   * A destructive step asks for the password again. It has the limits and
   * the generic refusal of sign-in, so it cannot be used to guess a password.
   */
  async function deleteAccount(
    session: AuthenticatedSession,
    input: Readonly<{ password: string; clientAddress: string }>,
  ): Promise<DeleteAccountOutcome> {
    const { account } = session
    const deletionTry = takeSignInTry(input.clientAddress, account.alias)
    if (deletionTry.kind === 'rate_limited') {
      return deletionTry
    }
    const check = await checkPassword(account, input.password)
    if (check === 'no_match') {
      return { kind: 'invalid_credentials' }
    }
    deletionTry.release()
    if (check === 'busy') {
      return { kind: 'server_busy' }
    }
    if (account.isDemo) {
      return { kind: 'demo_account_protected' }
    }
    deleteAccountById(database, account.id)
    return { kind: 'deleted' }
  }

  function summary(session: AuthenticatedSession): AccountSummary {
    return summarizeAccount(database, session.account)
  }

  function favourites(session: AuthenticatedSession): readonly string[] {
    return listFavouriteGameIds(database, session.account.id)
  }

  async function saveFavourite(
    session: AuthenticatedSession,
    gameId: string,
  ): Promise<SaveFavouriteOutcome> {
    if (!(await dependencies.isKnownGameId(gameId))) {
      return { kind: 'unknown_game' }
    }
    saveFavouriteGame(database, { accountId: session.account.id, gameId, now: clock() })
    return { kind: 'saved' }
  }

  function removeFavourite(session: AuthenticatedSession, gameId: string): void {
    removeFavouriteGame(database, { accountId: session.account.id, gameId })
  }

  function items(session: AuthenticatedSession, kind: AccountItemKind): readonly AccountItem[] {
    return listAccountItems(database, session.account.id, kind)
  }

  function markItemRead(
    session: AuthenticatedSession,
    kind: AccountItemKind,
    itemId: string,
  ): MarkReadOutcome {
    const marked = markAccountItemRead(database, {
      accountId: session.account.id,
      kind,
      itemId,
      now: clock(),
    })
    return { kind: marked ? 'marked' : 'not_found' }
  }

  return {
    register,
    signIn,
    deleteAccount,
    summary,
    favourites,
    saveFavourite,
    removeFavourite,
    items,
    markItemRead,
  }
}
