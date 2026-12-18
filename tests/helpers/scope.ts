const supportedScopes = ['full', 'critical'] as const

export type Scope = (typeof supportedScopes)[number]

/**
 * E2E_SCOPE selects the tests. "full", the default, runs each test.
 * "critical" leaves out the tests tagged `@full-run` and the routes that
 * repeat a template. The pull request check runs the critical set; a local
 * run and the release workflow run the full set.
 */
export function readScope(rawScope: string | undefined): Scope {
  if (rawScope === undefined || rawScope === '') {
    return 'full'
  }
  const scope = supportedScopes.find((name) => name === rawScope)
  if (scope === undefined) {
    throw new Error(`E2E_SCOPE must be one of ${supportedScopes.join(', ')}, got "${rawScope}"`)
  }
  return scope
}

export const scope = readScope(process.env.E2E_SCOPE)
