import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: import.meta.dirname })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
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

export default createJestConfig(config)
