import 'server-only'

import { closeSync, openSync } from 'node:fs'

/**
 * Account data files are readable by the server's user only. SQLite makes
 * a new file with the mode of the process umask, so this creates the file
 * first with mode 0600; SQLite then gives its -wal and -shm files the same
 * mode. A file that exists keeps its mode.
 */
const PRIVATE_FILE_MODE = 0o600

export function ensurePrivateFile(path: string): void {
  closeSync(openSync(path, 'a', PRIVATE_FILE_MODE))
}
