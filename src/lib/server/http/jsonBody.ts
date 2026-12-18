import 'server-only'

/**
 * Reads a JSON object from a request body. Only `application/json` passes,
 * and the body is read up to the limit: a longer body is refused when its
 * bytes pass the limit, whatever its `Content-Length` says.
 */
export type JsonBodyResult =
  | Readonly<{ ok: true; value: Readonly<Record<string, unknown>> }>
  | Readonly<{
      ok: false
      code: 'payload_too_large' | 'unsupported_media_type' | 'invalid_request'
    }>

function isJsonMediaType(contentType: string | null): boolean {
  const mediaType = contentType?.split(';')[0]?.trim().toLowerCase()
  return mediaType === 'application/json'
}

async function readLimitedText(request: Request, maximumBytes: number): Promise<string | null> {
  if (!request.body) {
    return ''
  }
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    total += value.byteLength
    if (total > maximumBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function readJsonObject(
  request: Request,
  maximumBytes: number,
): Promise<JsonBodyResult> {
  if (!isJsonMediaType(request.headers.get('content-type'))) {
    return { ok: false, code: 'unsupported_media_type' }
  }
  const declaredLength = Number(request.headers.get('content-length') ?? '0')
  if (declaredLength > maximumBytes) {
    return { ok: false, code: 'payload_too_large' }
  }
  try {
    const text = await readLimitedText(request, maximumBytes)
    if (text === null) {
      return { ok: false, code: 'payload_too_large' }
    }
    const value: unknown = JSON.parse(text)
    return isPlainObject(value) ? { ok: true, value } : { ok: false, code: 'invalid_request' }
  } catch {
    return { ok: false, code: 'invalid_request' }
  }
}

/** True when the object has exactly these keys: an unknown field is refused. */
export function hasExactKeys(
  value: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): boolean {
  const names = Object.keys(value)
  return names.length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}
