import 'server-only'

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/**
 * The password hash: scrypt of Node, with no package and no native binary.
 * This file imports nothing of the project, so the hash script of the owner
 * can run it with plain Node (`--conditions=react-server`).
 *
 * The cost is the OWASP equal-cost setting for 64 MiB: N = 2^16, r = 8,
 * p = 2. The hash text keeps its parameters, so a later cost change needs no
 * reset: a stored hash is checked with its own parameters.
 */
export const PASSWORD_HASH_COST = Object.freeze({
  logCost: 16,
  blockSize: 8,
  parallelization: 2,
})

const KEY_BYTES = 32
const SALT_BYTES = 16
const PASSWORD_MIN_CODE_POINTS = 8
const PASSWORD_MAX_CODE_POINTS = 128

/**
 * Limits for a stored hash text, so that a bad setting cannot ask for a huge
 * amount of memory or time. They allow a later rise of the cost.
 */
const MAXIMUM_LOG_COST = 20
const MAXIMUM_BLOCK_SIZE = 16
const MAXIMUM_PARALLELIZATION = 4
const MAXIMUM_HASH_MEMORY_BYTES = 256 * 1024 * 1024

const HASH_TEXT_PATTERN =
  /^\$scrypt\$ln=(\d{1,2}),r=(\d{1,2}),p=(\d)\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/

type HashCost = Readonly<{ logCost: number; blockSize: number; parallelization: number }>

type ParsedHash = HashCost & Readonly<{ salt: Buffer; key: Buffer }>

/**
 * The same password from two keyboards must give the same hash, so the text
 * is normalized with NFKC before the length check and the hash.
 */
export function normalizePasswordText(text: string): string {
  return text.normalize('NFKC')
}

/** The length rule counts code points of the normalized text, not UTF-16 units. */
export function isAcceptablePassword(text: string): boolean {
  const length = [...normalizePasswordText(text)].length
  return length >= PASSWORD_MIN_CODE_POINTS && length <= PASSWORD_MAX_CODE_POINTS
}

/** The memory that scrypt needs for one hash, and a little more for its own work. */
function memoryLimitFor(cost: HashCost): number {
  return 128 * 2 ** cost.logCost * cost.blockSize + 1024 * 1024
}

function deriveKey(password: string, salt: Buffer, cost: HashCost): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      normalizePasswordText(password),
      salt,
      KEY_BYTES,
      {
        N: 2 ** cost.logCost,
        r: cost.blockSize,
        p: cost.parallelization,
        maxmem: memoryLimitFor(cost),
      },
      (error, key) => (error ? reject(error) : resolve(key)),
    )
  })
}

function encodeBase64(bytes: Buffer): string {
  return bytes.toString('base64').replace(/=+$/, '')
}

function isCostInLimits(cost: HashCost): boolean {
  return (
    cost.logCost >= 1 &&
    cost.logCost <= MAXIMUM_LOG_COST &&
    cost.blockSize >= 1 &&
    cost.blockSize <= MAXIMUM_BLOCK_SIZE &&
    cost.parallelization >= 1 &&
    cost.parallelization <= MAXIMUM_PARALLELIZATION &&
    memoryLimitFor(cost) <= MAXIMUM_HASH_MEMORY_BYTES
  )
}

function parseHashText(text: string): ParsedHash | null {
  const match = HASH_TEXT_PATTERN.exec(text)
  if (!match) {
    return null
  }
  const [, logCost, blockSize, parallelization, salt, key] = match
  const cost = {
    logCost: Number(logCost),
    blockSize: Number(blockSize),
    parallelization: Number(parallelization),
  }
  if (!isCostInLimits(cost) || salt === undefined || key === undefined) {
    return null
  }
  return { ...cost, salt: Buffer.from(salt, 'base64'), key: Buffer.from(key, 'base64') }
}

/** True for a hash text of this module whose cost is inside the limits. */
export function isPasswordHashText(text: string): boolean {
  return parseHashText(text) !== null
}

/**
 * Hashes a password with a new random salt. The result has the PHC string
 * form: `$scrypt$ln=16,r=8,p=2$<salt>$<key>`, with base64 with no padding.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  const key = await deriveKey(password, salt, PASSWORD_HASH_COST)
  const { logCost, blockSize, parallelization } = PASSWORD_HASH_COST
  return `$scrypt$ln=${logCost},r=${blockSize},p=${parallelization}$${encodeBase64(salt)}$${encodeBase64(key)}`
}

/**
 * Checks a password against a stored hash with the parameters of that hash,
 * and compares the two keys in constant time. A hash text that cannot be
 * read gives false: it never throws to the caller.
 */
export async function verifyPassword(password: string, hashText: string): Promise<boolean> {
  const parsed = parseHashText(hashText)
  if (!parsed) {
    return false
  }
  const key = await deriveKey(password, parsed.salt, parsed)
  return key.length === parsed.key.length && timingSafeEqual(key, parsed.key)
}
