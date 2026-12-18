import 'server-only'

/**
 * The one log of the account server code. A line holds a fixed text and
 * reason codes only: never a setting value, a token, a password, a hash, an
 * alias or a request body.
 */
export function logAccountsLine(line: string): void {
  console.info(`[accounts] ${line}`)
}

export function logAccountsWarning(line: string): void {
  console.warn(`[accounts] ${line}`)
}
