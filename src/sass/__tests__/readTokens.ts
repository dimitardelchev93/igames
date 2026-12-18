import { compileSass } from '../../../tests/helpers/sass'
import { type LengthUnit, lengthInPixels, rootFontSize } from './cssLengths'

export type Tokens = ReadonlyMap<string, string>

function readDeclarationsOf(rule: string): [string, string][] {
  return [...rule.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
    name,
    value.trim(),
  ])
}

/**
 * The tokens of every top-level `:root` rule of the token files, in source
 * order. A `:root` rule inside a media query is left out.
 */
export function readRootTokens(): Tokens {
  const css = compileSass(`@use 'tokens';`)
  return new Map(
    [...css.matchAll(/^:root \{([^}]*)\}/gm)].flatMap(([, rule = '']) => readDeclarationsOf(rule)),
  )
}

/**
 * The tokens that a media query sets again, keyed by the media condition.
 */
export function readMediaTokens(): ReadonlyMap<string, Tokens> {
  const css = compileSass(`@use 'tokens';`)
  return new Map(
    [...css.matchAll(/^@media ([^{]+)\{\s*:root \{([^}]*)\}/gm)].map(
      ([, condition = '', rule = '']) => [condition.trim(), new Map(readDeclarationsOf(rule))],
    ),
  )
}

/**
 * Replaces each `var(--name)` with the value of the token, until no token is
 * left. A fallback inside `var()` is not supported: the token files use none.
 */
export function substituteTokens(value: string, tokens: Tokens): string {
  let result = value
  for (let depth = 0; depth < 10 && result.includes('var(--'); depth++) {
    result = result.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      const token = tokens.get(name)
      if (token === undefined) {
        throw new Error(`Unknown token ${name} in ${value}`)
      }
      return `(${token})`
    })
  }
  return result
}

const mathFunctions: Readonly<Record<string, (...values: number[]) => number>> = {
  clamp: (lowest = 0, preferred = 0, highest = 0) => Math.min(Math.max(lowest, preferred), highest),
  min: Math.min,
  max: Math.max,
}

/**
 * Evaluates numbers, + - * /, parentheses, and clamp, min and max.
 */
function evaluateArithmetic(expression: string): number {
  const parts = expression.match(/\d*\.?\d+|[a-z]+|[-+*/(),]/g) ?? []
  let position = 0
  const next = () => parts[position++]
  const peek = () => parts[position]

  function readTerm(): number {
    const part = next()
    if (part === '-') {
      return -readTerm()
    }
    if (part === '(') {
      const value = readSum()
      next()
      return value
    }
    if (part && part in mathFunctions) {
      next()
      const values = [readSum()]
      while (peek() === ',') {
        next()
        values.push(readSum())
      }
      next()
      return mathFunctions[part]?.(...values) ?? Number.NaN
    }
    return Number(part)
  }

  function readProduct(): number {
    let value = readTerm()
    while (peek() === '*' || peek() === '/') {
      value = next() === '*' ? value * readTerm() : value / readTerm()
    }
    return value
  }

  function readSum(): number {
    let value = readProduct()
    while (peek() === '+' || peek() === '-') {
      value = next() === '+' ? value + readProduct() : value - readProduct()
    }
    return value
  }

  const value = readSum()
  if (position !== parts.length || Number.isNaN(value)) {
    throw new Error(`Cannot evaluate ${expression}`)
  }
  return value
}

/**
 * The length in px of a value made of tokens, numbers, px, rem, em, vw,
 * calc, min, max and clamp, at the given window width and font size.
 */
export function resolvePixels(
  value: string,
  tokens: Tokens,
  { windowWidth = 1600, fontSize = rootFontSize }: { windowWidth?: number; fontSize?: number } = {},
): number {
  const expression = substituteTokens(value, tokens)
    .replace(/calc\(/g, '(')
    .replace(
      /(\d*\.?\d+)(px|rem|em|vw)\b/g,
      (_, amount: string, unit: LengthUnit) =>
        `(${lengthInPixels(Number(amount), unit, { fontSize, windowWidth })})`,
    )
  if (!/^(?:[\d.\s+\-*/(),]|clamp|min|max)*$/.test(expression)) {
    throw new Error(`Cannot resolve ${value} to px: ${expression}`)
  }
  return evaluateArithmetic(expression)
}
