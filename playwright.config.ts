import { randomBytes } from 'node:crypto'
import path from 'node:path'

import { defineConfig, devices, type PlaywrightTestConfig, type Project } from '@playwright/test'

import { accountsTestDemo, withNewAccountsDataFolder } from './tests/helpers/accountsServer'
import { scope } from './tests/helpers/scope'
import {
  chromiumOnlyTag,
  enginesWithoutStyledSelect,
  fullRunTag,
  ownViewportTag,
  styledSelectTag,
} from './tests/helpers/tags'

const defaultTestPort = 3211
const supportedEngines = ['chromium', 'firefox', 'webkit'] as const

type Engine = (typeof supportedEngines)[number]

/**
 * Parallel worktrees run their browser tests at the same time, so each run can
 * pick its own production-server port through E2E_PORT. The gallery server
 * takes the next port.
 */
function readTestPort(rawPort: string | undefined): number {
  if (rawPort === undefined || rawPort === '') {
    return defaultTestPort
  }
  const port = Number(rawPort)
  if (!Number.isInteger(port) || port < 1024 || port > 65534) {
    throw new Error(`E2E_PORT must be an integer from 1024 to 65534, got "${rawPort}"`)
  }
  return port
}

function isEngine(name: string): name is Engine {
  return (supportedEngines as readonly string[]).includes(name)
}

/**
 * E2E_ENGINES selects the browser engines, for example "chromium,firefox".
 * The default is all three. Each browser job of the workflows sets one engine.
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

const testPort = readTestPort(process.env.E2E_PORT)
const baseURL = `http://127.0.0.1:${testPort}`

/**
 * The component gallery is a separate build in `.next-gallery`, served on
 * the next port, so the page tests keep running on the production build.
 */
const galleryPort = testPort + 1
const galleryBaseURL = `http://127.0.0.1:${galleryPort}`

/**
 * The accounts test server runs the same build with accounts on, on the
 * port after the gallery. Every other test keeps the default server, where
 * accounts are off as in production.
 */
const accountsPort = testPort + 2
const accountsBaseURL = `http://127.0.0.1:${accountsPort}`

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
    ...(enginesWithoutStyledSelect.includes(engine) ? [styledSelectTag] : []),
    ...(scope === 'critical' ? [fullRunTag] : []),
  ]
  return tags.length === 0 ? undefined : new RegExp(tags.join('|'))
}

/**
 * The gallery tests live in their own folder and run once per engine against
 * the gallery server. The page projects leave that folder out.
 */
const galleryTestFiles = '**/gallery/**'

/** The account tests run on the accounts test server; the page projects leave them out. */
const accountsTestFiles = '**/accounts/**'

function projectsFor(engine: Engine): Project[] {
  return [
    {
      name: `${engine}-desktop`,
      testIgnore: [galleryTestFiles, accountsTestFiles],
      grepInvert: excludedTags(engine, true),
      use: {
        ...desktopDevices[engine],
        viewport: { width: 1600, height: 900 },
      },
    },
    {
      name: `${engine}-phone`,
      testIgnore: [galleryTestFiles, accountsTestFiles],
      grepInvert: excludedTags(engine, false),
      use: {
        ...desktopDevices[engine],
        ...phoneEmulation[engine],
        viewport: { width: 402, height: 874 },
      },
    },
    {
      name: `${engine}-gallery`,
      testMatch: galleryTestFiles,
      grepInvert: excludedTags(engine, true),
      use: {
        ...desktopDevices[engine],
        viewport: { width: 1600, height: 900 },
        baseURL: galleryBaseURL,
      },
    },
    {
      name: `${engine}-accounts-desktop`,
      testMatch: accountsTestFiles,
      grepInvert: excludedTags(engine, true),
      use: {
        ...desktopDevices[engine],
        viewport: { width: 1600, height: 900 },
        baseURL: accountsBaseURL,
      },
    },
    {
      name: `${engine}-accounts-phone`,
      testMatch: accountsTestFiles,
      grepInvert: excludedTags(engine, false),
      use: {
        ...desktopDevices[engine],
        ...phoneEmulation[engine],
        viewport: { width: 402, height: 874 },
        baseURL: accountsBaseURL,
      },
    },
  ]
}

type WebServer = Extract<NonNullable<PlaywrightTestConfig['webServer']>, readonly unknown[]>[number]

/**
 * A check workflow builds the release package and the gallery one time and
 * gives each browser job those bytes, so no job builds again.
 * E2E_SITE_BUNDLE is the unpacked release bundle, the folder that holds
 * `server.js`: the page tests then run on the packaged server.
 * E2E_GALLERY_PREBUILT=1 says that `.next-gallery` holds a finished gallery
 * build. Without them a run builds both itself, as a local `yarn test:e2e`
 * does.
 */
const siteBundle = process.env.E2E_SITE_BUNDLE
const galleryIsPrebuilt = process.env.E2E_GALLERY_PREBUILT === '1'

const siteServer: WebServer =
  siteBundle === undefined || siteBundle === ''
    ? {
        command: `yarn build && yarn start --port ${testPort}`,
        url: `${baseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 240_000,
      }
    : {
        command: 'node server.js',
        cwd: path.resolve(siteBundle),
        env: { PORT: String(testPort), HOSTNAME: '127.0.0.1' },
        url: `${baseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 60_000,
      }

const galleryServer: WebServer = {
  command: galleryIsPrebuilt
    ? `IGAMES_GALLERY=1 yarn start --port ${galleryPort}`
    : `IGAMES_GALLERY=1 yarn build && IGAMES_GALLERY=1 yarn start --port ${galleryPort}`,
  url: `${galleryBaseURL}/api/health`,
  reuseExistingServer: false,
  timeout: galleryIsPrebuilt ? 60_000 : 240_000,
}

/**
 * The settings of the accounts test server: a signing key that each run
 * makes and never writes down, a new data folder (made by the start
 * command), the origin of the server, and the seeded demo account of the
 * tests. Nothing of them is a production value.
 */
const accountsServerEnv = {
  IGAMES_ACCOUNTS: 'on',
  AUTH_SECRET: randomBytes(32).toString('base64'),
  IGAMES_PUBLIC_ORIGIN: accountsBaseURL,
  IGAMES_DEMO_ACCOUNT_ALIAS: accountsTestDemo.alias,
  IGAMES_DEMO_ACCOUNT_PASSWORD_HASH: accountsTestDemo.syntheticPasswordHash,
}

/**
 * The accounts server starts after the site server, so it uses the build
 * that the site server made, or the same release bundle.
 */
const accountsServer: WebServer =
  siteBundle === undefined || siteBundle === ''
    ? {
        command: withNewAccountsDataFolder(`yarn start --port ${accountsPort}`),
        env: accountsServerEnv,
        url: `${accountsBaseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 60_000,
      }
    : {
        command: withNewAccountsDataFolder('node server.js'),
        cwd: path.resolve(siteBundle),
        env: { ...accountsServerEnv, PORT: String(accountsPort), HOSTNAME: '127.0.0.1' },
        url: `${accountsBaseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 60_000,
      }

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
  /**
   * Playwright starts the servers one after the other, so the two builds
   * never run at the same time, and the accounts server finds the site build.
   */
  webServer: [siteServer, galleryServer, accountsServer],
})
