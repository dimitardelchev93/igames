/**
 * @jest-environment node
 */
import { hashPassword } from '@/lib/server/passwords/passwordHash'
import { resetAccountRuntimeForTests } from '@/lib/server/runtime/accountRuntime'

import * as registerRoute from '../register/route'
import * as signInRoute from '../sign-in/route'
import {
  NO_PARAMS,
  accountsOnEnvironment,
  apiRequest,
  createDataDirectory,
  removeDataDirectory,
  startTestAccounts,
} from './accountApiHarness'

const TAKEN_ALIAS = 'taken-demo'
const OWNER_PASSWORD = 'synthetic-owner-password'

let dataDirectory: string
const infoLines: string[] = []
const warningLines: string[] = []

beforeEach(() => {
  dataDirectory = createDataDirectory()
  infoLines.length = 0
  warningLines.length = 0
  jest.spyOn(console, 'info').mockImplementation((line: unknown) => {
    infoLines.push(String(line))
  })
  jest.spyOn(console, 'warn').mockImplementation((line: unknown) => {
    warningLines.push(String(line))
  })
})

afterEach(async () => {
  await resetAccountRuntimeForTests()
  removeDataDirectory(dataDirectory)
  jest.restoreAllMocks()
})

function credentials(password: string) {
  return { body: { alias: TAKEN_ALIAS, password }, address: '203.0.113.7' }
}

/**
 * Each registration and each sign-in computes a password hash at the cost of
 * production, and the test hashes the demo password too. Four of them take
 * more than the default five seconds on a busy machine.
 */
jest.setTimeout(30_000)

describe('a demo alias that a registered account already has', () => {
  it('logs one warning, makes no demo account and leaves that account unchanged', async () => {
    await startTestAccounts({ environment: accountsOnEnvironment(dataDirectory) })
    const registered = await registerRoute.POST(
      apiRequest('POST', '/api/account/register', credentials(OWNER_PASSWORD)),
      NO_PARAMS,
    )
    expect(registered.status).toBe(201)

    const demoPassword = 'synthetic-demo-password'
    const demoHash = await hashPassword(demoPassword)
    await startTestAccounts({
      environment: accountsOnEnvironment(dataDirectory, {
        IGAMES_DEMO_ACCOUNT_ALIAS: TAKEN_ALIAS,
        IGAMES_DEMO_ACCOUNT_PASSWORD_HASH: demoHash,
      }),
    })
    const ownerSignIn = await signInRoute.POST(
      apiRequest('POST', '/api/account/sign-in', credentials(OWNER_PASSWORD)),
      NO_PARAMS,
    )
    const demoSignIn = await signInRoute.POST(
      apiRequest('POST', '/api/account/sign-in', credentials(demoPassword)),
      NO_PARAMS,
    )

    expect(warningLines).toContain(
      '[accounts] demo account: alias_taken; a registered account has the demo alias, so no demo account was made and that account is unchanged',
    )
    expect(infoLines).toContain('[accounts] accounts on')
    expect(ownerSignIn.status).toBe(200)
    expect(demoSignIn.status).toBe(401)
    const logs = [...infoLines, ...warningLines].join('\n')
    expect(logs).not.toContain(TAKEN_ALIAS)
    expect(logs).not.toContain(demoHash)
  })
})
