import { fileURLToPath } from 'node:url'

import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'
import jest from 'eslint-plugin-jest'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import playwright from 'eslint-plugin-playwright'
import testingLibrary from 'eslint-plugin-testing-library'
import tseslint from 'typescript-eslint'

const gitignorePath = fileURLToPath(new URL('.gitignore', import.meta.url))
const unitTestFiles = [
  'src/**/__tests__/**/*.{ts,tsx}',
  'scripts/__tests__/**/*.ts',
  'tests/setup/**/*.ts',
]
const browserTestFiles = ['tests/e2e/**/*.ts', 'tests/helpers/**/*.ts']

export default defineConfig([
  includeIgnoreFile(gitignorePath, 'project/gitignore'),
  globalIgnores([
    '.next/**',
    '.next-gallery/**',
    'out/**',
    'build/**',
    'coverage/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    'next-env.d.ts',
    '.claude/**',
  ]),
  ...nextVitals,
  ...nextTypeScript,
  {
    name: 'project/accessibility',
    files: ['**/*.{jsx,tsx}'],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  {
    name: 'project/typed-rules',
    files: ['**/*.{ts,tsx,mts}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    name: 'project/unit-tests',
    files: unitTestFiles,
    extends: [jest.configs['flat/recommended'], testingLibrary.configs['flat/react']],
    rules: {
      'jest/no-focused-tests': 'error',
      'jest/no-disabled-tests': 'error',
    },
  },
  {
    name: 'project/browser-tests',
    files: browserTestFiles,
    extends: [playwright.configs['flat/recommended']],
    rules: {
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/missing-playwright-await': 'error',
    },
  },
  prettier,
])
