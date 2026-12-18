import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: import.meta.dirname })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^server-only$': '<rootDir>/node_modules/server-only/empty.js',
  },
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.test.{ts,tsx}',
    '<rootDir>/scripts/__tests__/**/*.test.ts',
  ],
  testPathIgnorePatterns: [
    '<rootDir>/.claude/',
    '<rootDir>/.next/',
    '<rootDir>/.next-gallery/',
    '<rootDir>/tests/e2e/',
  ],
  modulePathIgnorePatterns: ['<rootDir>/.claude/', '<rootDir>/.next-gallery/'],
  watchPathIgnorePatterns: ['<rootDir>/.claude/'],
  clearMocks: true,
}

/**
 * next/jest transforms no package in node_modules outside its own list (the
 * transpiled packages of Next.js), and a custom pattern can only add to the
 * ignore list. jose is an ES module only, so Jest needs it transformed: this
 * adds jose, and nothing else, to the list in the node_modules pattern. The
 * config stops with an error if that pattern changes its form.
 */
const TRANSPILED_LIST_START = '/node_modules/(?!.pnpm)(?!('
const PACKAGES_FOR_JEST_TO_TRANSFORM = 'jose'

function transformJoseToo(pattern: string): string {
  if (pattern === '/node_modules/') {
    return `/node_modules/(?!${PACKAGES_FOR_JEST_TO_TRANSFORM}/)`
  }
  return pattern.startsWith(TRANSPILED_LIST_START)
    ? pattern.replace(
        TRANSPILED_LIST_START,
        `${TRANSPILED_LIST_START}${PACKAGES_FOR_JEST_TO_TRANSFORM}|`,
      )
    : pattern
}

export default async function jestConfig(): Promise<Config> {
  const resolvedConfig = await createJestConfig(config)()
  const transformIgnorePatterns = (resolvedConfig.transformIgnorePatterns ?? []).map(
    transformJoseToo,
  )
  if (
    !transformIgnorePatterns.some((pattern) => pattern.includes(PACKAGES_FOR_JEST_TO_TRANSFORM))
  ) {
    throw new Error('jest.config.ts: the node_modules pattern of next/jest has a new form.')
  }
  return { ...resolvedConfig, transformIgnorePatterns }
}
