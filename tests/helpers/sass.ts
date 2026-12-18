import path from 'node:path'

import { compileString } from 'sass'

/**
 * The shared Sass folder, `src/sass`. Jest and Playwright both compile test
 * stylesheets against it, so each `@use` loads the real partials.
 */
export const projectSassFolder = path.resolve(__dirname, '../../src/sass')

/**
 * Compiles a test stylesheet the way the build reads the shared partials,
 * with expanded output so a test can read single rules.
 */
export function compileSass(
  source: string,
  loadPaths: readonly string[] = [projectSassFolder],
): string {
  return compileString(source, { loadPaths: [...loadPaths], style: 'expanded' }).css
}
