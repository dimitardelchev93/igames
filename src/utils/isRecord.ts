/**
 * True for an object that is not null and not an array. Untrusted JSON
 * passes this check before code reads its fields, on the server and in the
 * browser.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
