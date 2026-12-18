import 'server-only'

import type { DatabaseSync } from 'node:sqlite'

import type { KnownGameIdCheck } from '../catalogue/knownGameIds'
import { runInTransaction } from '../database/transaction'
import type { DemoAccountSettings } from '../settings/accountSettings'
import { findAccountByAlias, hasDemoAccount, insertAccount } from './accountStore'
import {
  DEMO_ACCOUNT_FAVOURITE_GAME_IDS,
  DEMO_ACCOUNT_INITIALS,
  DEMO_ACCOUNT_PROFILE,
} from './displayProfiles'
import { saveFavouriteGame } from './favouriteStore'

export type DemoSeedOutcome = 'created' | 'present' | 'alias_taken'

/**
 * Creates the seeded demo account one time, only when no demo account
 * exists. A later start or release never overwrites it, so its favourites
 * and read marks stay. The settings hold a password hash, never a password.
 */
export async function seedDemoAccount(options: {
  database: DatabaseSync
  demoAccount: DemoAccountSettings
  now: number
  isKnownGameId: KnownGameIdCheck
  createAccountId: () => string
}): Promise<DemoSeedOutcome> {
  const { database, demoAccount, now } = options
  if (hasDemoAccount(database)) {
    return 'present'
  }
  const knownFavourites: string[] = []
  for (const gameId of DEMO_ACCOUNT_FAVOURITE_GAME_IDS) {
    if (await options.isKnownGameId(gameId)) {
      knownFavourites.push(gameId)
    }
  }
  return runInTransaction(database, (): DemoSeedOutcome => {
    if (hasDemoAccount(database)) {
      return 'present'
    }
    if (findAccountByAlias(database, demoAccount.alias)) {
      return 'alias_taken'
    }
    const accountId = options.createAccountId()
    insertAccount(database, {
      id: accountId,
      alias: demoAccount.alias,
      passwordHash: demoAccount.passwordHash,
      isDemo: true,
      initials: DEMO_ACCOUNT_INITIALS,
      profile: DEMO_ACCOUNT_PROFILE,
      now,
    })
    knownFavourites.forEach((gameId, index) => {
      saveFavouriteGame(database, { accountId, gameId, now: now - index })
    })
    return 'created'
  })
}
