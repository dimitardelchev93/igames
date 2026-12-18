/**
 * The seeded demo account of the accounts test server: a synthetic test
 * password, which is not a secret, and the scrypt hash of that password in
 * the server's form, made one time with `yarn -s account:hash-password`, so
 * the server starts with no hash work. Only `playwright.config.ts` gives them
 * to the local test server, through its environment. The application never
 * reads this file, so a production server gets its demo account only from its
 * own runtime settings.
 */
export const accountsTestDemo = Object.freeze({
  alias: 'e2e-demo',
  syntheticPassword: 'e2e-throwaway-demo-password',
  syntheticPasswordHash:
    '$scrypt$ln=16,r=8,p=2$KxtuZDCMd7u+ZEDjuOkBCQ$ECJGQrTFRgjEsUzsC4FiHoSFHiwd3WrnE6Hd+RbJ8FE',
})

/**
 * A shell step that makes a new empty data folder for one run of the
 * accounts test server and starts the server with it, so no run sees the
 * accounts of an earlier run.
 */
export function withNewAccountsDataFolder(startCommand: string): string {
  return `IGAMES_DATA_DIR="$(mktemp -d "\${TMPDIR:-/tmp}/igames-e2e-accounts-XXXXXX")" && export IGAMES_DATA_DIR && exec ${startCommand}`
}
