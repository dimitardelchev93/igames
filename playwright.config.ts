import { defineConfig, devices, type Project } from '@playwright/test'

import { chromiumOnlyTag, ownViewportTag } from './tests/helpers/tags'

const defaultTestPort = 3211
const supportedEngines = ['chromium', 'firefox', 'webkit'] as const

type Engine = (typeof supportedEngines)[number]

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

function isEngine(name: string): name is Engine {
  return (supportedEngines as readonly string[]).includes(name)
}

/**
 * E2E_ENGINES selects the browser engines, for example "chromium,firefox".
 * The default is all three, because both workflows install them.
 */
function readEngines(rawEngines: string | undefined): readonly Engine[] {
  if (rawEngines === undefined || rawEngines === '') {
    return supportedEngines
  }
  const names = rawEngines.split(',').map((name) => name.trim())
  const engines = names.filter(isEngine)
  if (engines.length !== names.length || new Set(engines).size !== engines.length) {
    throw new Error(
      `E2E_ENGINES must list each of ${supportedEngines.join(', ')} at most once, separated by commas, got "${rawEngines}"`,
    )
  }
  return engines
}

const desktopDevices: Record<Engine, Project['use']> = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
}

/**
 * Firefox has no mobile emulation, so its phone project keeps the size, the
 * pixel density and touch input only.
 */
const phoneEmulation: Record<Engine, Project['use']> = {
  chromium: { deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  firefox: { deviceScaleFactor: 3, hasTouch: true },
  webkit: { deviceScaleFactor: 3, isMobile: true, hasTouch: true },
}

function excludedTags(engine: Engine, setsOwnViewport: boolean): RegExp | undefined {
  const tags = [
    ...(engine === 'chromium' ? [] : [chromiumOnlyTag]),
    ...(setsOwnViewport ? [] : [ownViewportTag]),
  ]
  return tags.length === 0 ? undefined : new RegExp(tags.join('|'))
}

function projectsFor(engine: Engine): Project[] {
  return [
    {
      name: `${engine}-desktop`,
      grepInvert: excludedTags(engine, true),
      use: {
        ...desktopDevices[engine],
        viewport: { width: 1600, height: 900 },
      },
    },
    {
      name: `${engine}-phone`,
      grepInvert: excludedTags(engine, false),
      use: {
        ...desktopDevices[engine],
        ...phoneEmulation[engine],
        viewport: { width: 402, height: 874 },
      },
    },
  ]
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
  projects: readEngines(process.env.E2E_ENGINES).flatMap(projectsFor),
  webServer: {
    command: `yarn build && yarn start --port ${testPort}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
})
