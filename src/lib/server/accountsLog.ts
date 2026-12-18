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

/**
 * Logs that a step failed, with the error class name only and never its message.
 */
export function logAccountsFault(step: string, error: unknown): void {
  logAccountsWarning(`${step} failed: ${error instanceof Error ? error.name : 'unknown'}`)
}
