import path from 'node:path'

import { compileString } from 'sass'

const sassFolder = path.resolve(__dirname, '..')

export function compileSass(source: string, loadPaths: readonly string[] = [sassFolder]): string {
  return compileString(source, { loadPaths: [...loadPaths], style: 'expanded' }).css
}

/**
 * Reads the declarations of one rule from compiled CSS, for rules that a test
 * writes with a unique class name.
 */
export function readDeclarations(css: string, selector: string): Record<string, string> {
  const rule = new RegExp(`${selector.replace('.', '\\.')} \\{([^}]*)\\}`).exec(css)
  if (!rule?.[1]) {
    throw new Error(`No rule ${selector} in:\n${css}`)
  }
  return Object.fromEntries(
    rule[1]
      .split(';')
      .map((declaration) => declaration.trim())
      .filter(Boolean)
      .map((declaration) => {
        const separator = declaration.indexOf(':')
        return [declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim()]
      }),
  )
}
