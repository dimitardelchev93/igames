import 'server-only'

/**
 * Reads one cookie of the `Cookie` request header. The value is taken as it
 * is: a session token is base64url text and needs no decoding. A name that
 * appears more than once gives null, so a planted second cookie cannot win.
 */
export function readRequestCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) {
    return null
  }
  const values = header
    .split(';')
    .map((pair) => pair.trim())
    .filter((pair) => pair.startsWith(`${name}=`))
    .map((pair) => pair.slice(name.length + 1))
  const [value] = values
  return values.length === 1 && value ? value : null
}
