import { stdin, stderr, stdout } from 'node:process'

import type * as PasswordHash from '../src/lib/server/passwords/passwordHash'

/**
 * Makes the password hash of the seeded demo account, in the terminal of
 * the owner. The password comes from a hidden prompt (asked two times) or
 * from standard input, never from an argument, so it is not kept in the
 * shell history. The script prints only the hash, on standard output.
 *
 *   yarn -s account:hash-password
 *   printf '%s' "$PASSWORD" | yarn -s account:hash-password
 *
 * It uses the hash module of the server, so the hash has the server's form
 * and cost. Run it through the package script, which sets the condition
 * that the `server-only` marker needs outside the framework.
 */
const passwordHashModule = new URL('../src/lib/server/passwords/passwordHash.ts', import.meta.url)
const { hashPassword, isAcceptablePassword } = (await import(
  passwordHashModule.href
)) as typeof PasswordHash

const ENTER_KEYS = new Set(['\r', '\n'])
const CANCEL_KEYS = new Set(['\u0003', '\u0004'])
const ERASE_KEYS = new Set(['\u007f', '\b'])

function fail(message: string): never {
  stderr.write(`${message}\n`)
  process.exit(1)
}

/** Reads one line from the terminal with no echo of the typed characters. */
function promptHidden(question: string): Promise<string> {
  stderr.write(question)
  stdin.setRawMode(true)
  stdin.setEncoding('utf8')
  stdin.resume()
  let text = ''
  return new Promise((resolve, reject) => {
    const finish = (): void => {
      stdin.off('data', onData)
      stdin.setRawMode(false)
      stdin.pause()
      stderr.write('\n')
    }
    const onData = (chunk: string): void => {
      for (const character of chunk) {
        if (ENTER_KEYS.has(character)) {
          finish()
          resolve(text)
          return
        }
        if (CANCEL_KEYS.has(character)) {
          finish()
          reject(new Error('Cancelled.'))
          return
        }
        text = ERASE_KEYS.has(character) ? [...text].slice(0, -1).join('') : text + character
      }
    }
    stdin.on('data', onData)
  })
}

async function readPipedPassword(): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
  }
  return Buffer.concat(chunks)
    .toString('utf8')
    .replace(/\r?\n$/, '')
}

async function readPassword(): Promise<string> {
  if (!stdin.isTTY) {
    return readPipedPassword()
  }
  const password = await promptHidden('Password of the seeded demo account (not shown): ')
  const repeated = await promptHidden('The same password again: ')
  if (password !== repeated) {
    fail('The two passwords differ. Nothing was printed.')
  }
  return password
}

if (process.argv.length > 2) {
  fail(
    'This script takes no argument. Type the password at the prompt, or send it on standard input.',
  )
}

try {
  const password = await readPassword()
  if (!isAcceptablePassword(password)) {
    fail('The password must have 8 to 128 characters. Nothing was printed.')
  }
  stdout.write(`${await hashPassword(password)}\n`)
} catch (error) {
  fail(error instanceof Error ? error.message : 'The hash failed.')
}
