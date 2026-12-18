/**
 * Runs one time when a server starts, before it takes requests. In the Node
 * runtime it starts accounts, so a bad setting is logged at start and the
 * database is ready for the first request. It never throws: each failure
 * ends as "accounts off" with one log line, and the site starts as before.
 * The build does not start accounts.
 */
export async function register(): Promise<void> {
  if (
    process.env.NEXT_RUNTIME !== 'nodejs' ||
    process.env.NEXT_PHASE === 'phase-production-build'
  ) {
    return
  }
  try {
    const { getAccountRuntime } = await import('./lib/server/runtime/accountRuntime')
    await getAccountRuntime()
  } catch {
    console.warn('[accounts] accounts off: start_failed')
  }
}
