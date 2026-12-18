import 'server-only'

import { accessSync, constants, statSync } from 'node:fs'

import type { AccountsOffReason } from '../settings/accountSettings'

/**
 * Checks the data folder before the database module loads, so a missing or
 * read-only folder turns accounts off without loading `node:sqlite`. It
 * reads the folder's state only: it creates nothing and reads no file in it.
 */
export function findDataDirectoryFault(
  dataDirectory: string,
): Extract<AccountsOffReason, 'data_dir_not_found' | 'data_dir_not_writable'> | null {
  try {
    if (!statSync(dataDirectory).isDirectory()) {
      return 'data_dir_not_found'
    }
  } catch {
    return 'data_dir_not_found'
  }
  try {
    accessSync(dataDirectory, constants.W_OK | constants.X_OK)
  } catch {
    return 'data_dir_not_writable'
  }
  return null
}
