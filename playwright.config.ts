import { defineConfig, devices } from '@playwright/test'

const defaultTestPort = 3211

/**
 * Parallel worktrees run their browser tests at the same time, so each run can
 * pick its own production-server port through E2E_PORT.
 */
function readTestPort(rawPort: string | undefined): number {
  if (rawPort === undefined || rawPort === '') {
    return defaultTestPort
  }
  const port = Number(rawPort)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`E2E_PORT must be an integer from 1024 to 65535, got "${rawPort}"`)
  }
  return port
}

const testPort = readTestPort(process.env.E2E_PORT)
const baseURL = `http://127.0.0.1:${testPort}`

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1600, height: 900 },
      },
    },
    {
      name: 'phone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 402, height: 874 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `yarn build && yarn start --port ${testPort}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
})
