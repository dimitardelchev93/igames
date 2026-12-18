/**
 * @jest-environment node
 */
import { spawnSync } from 'node:child_process'
import { scryptSync } from 'node:crypto'
import { resolve } from 'node:path'

const script = resolve(__dirname, '../hash-password.mts')
const SYNTHETIC_PASSWORD = 'synthetic-owner-test-password'

/** Runs the script as the package script does, with the password on standard input. */
function runScript(input: string, args: readonly string[] = []) {
  return spawnSync(
    process.execPath,
    [
      '--conditions=react-server',
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      script,
      ...args,
    ],
    { input, encoding: 'utf8' },
  )
}

describe('hash-password script', () => {
  it('prints only the hash of the password from standard input', () => {
    const result = runScript(`${SYNTHETIC_PASSWORD}\n`)
    const match = /^\$scrypt\$ln=16,r=8,p=2\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})\n$/.exec(
      result.stdout,
    )

    expect(result.status).toBe(0)
    expect(result.stderr).toBe('')
    expect(match).not.toBeNull()
    const salt = Buffer.from(match?.[1] ?? '', 'base64')
    const key = scryptSync(SYNTHETIC_PASSWORD, salt, 32, {
      N: 2 ** 16,
      r: 8,
      p: 2,
      maxmem: 80 * 1024 * 1024,
    })
    expect(match?.[2]).toBe(key.toString('base64').replace(/=+$/, ''))
    expect(result.stdout).not.toContain(SYNTHETIC_PASSWORD)
  })

  it('refuses a password given as an argument and prints nothing', () => {
    const result = runScript('', [SYNTHETIC_PASSWORD])

    expect(result.status).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).not.toContain(SYNTHETIC_PASSWORD)
  })

  it('refuses a password that is too short and prints nothing', () => {
    const result = runScript('short')

    expect(result.status).toBe(1)
    expect(result.stdout).toBe('')
  })
})
