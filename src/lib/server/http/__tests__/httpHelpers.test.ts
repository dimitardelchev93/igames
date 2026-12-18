/**
 * @jest-environment node
 */
import { readClientAddress } from '../clientAddress'
import { hasExactKeys, readJsonObject } from '../jsonBody'
import { readRequestCookie } from '../requestCookies'

function requestWith(headers: Record<string, string>, body?: BodyInit): Request {
  return new Request('http://localhost:3382/api/account/register', {
    method: 'POST',
    headers,
    body,
  })
}

describe('readClientAddress', () => {
  it.each([
    ['the right-most entry that the proxy added', '10.0.0.1, 203.0.113.7', '203.0.113.7'],
    ['one entry', '203.0.113.8', '203.0.113.8'],
    ['an IPv6 entry', '2001:db8::1', '2001:db8::1'],
    ['a forged right-most value that is no address', '203.0.113.9, not-an-address', 'unknown'],
  ])('uses %s', (_case, forwardedFor, expected) => {
    expect(readClientAddress(requestWith({ 'X-Forwarded-For': forwardedFor }))).toBe(expected)
  })

  it('puts a request with no header in the shared bucket', () => {
    expect(readClientAddress(requestWith({}))).toBe('unknown')
  })
})

describe('readRequestCookie', () => {
  it('reads one cookie and refuses a name that appears twice', () => {
    expect(
      readRequestCookie(requestWith({ Cookie: 'a=1; igames-session=tok.en.x' }), 'igames-session'),
    ).toBe('tok.en.x')
    expect(
      readRequestCookie(
        requestWith({ Cookie: 'igames-session=1; igames-session=2' }),
        'igames-session',
      ),
    ).toBeNull()
    expect(
      readRequestCookie(requestWith({ Cookie: 'igames-session-hint=1' }), 'igames-session'),
    ).toBeNull()
  })
})

describe('readJsonObject', () => {
  it('reads a JSON object with a charset parameter', async () => {
    const result = await readJsonObject(
      requestWith({ 'Content-Type': 'application/json; charset=utf-8' }, '{"alias":"a"}'),
      4096,
    )

    expect(result).toEqual({ ok: true, value: { alias: 'a' } })
  })

  it('refuses a body over the limit even when Content-Length is absent or false', async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(`{"a":"${'x'.repeat(5000)}"}`))
        controller.close()
      },
    })
    const request = new Request('http://localhost:3382/x', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '10' },
      body: stream,
      duplex: 'half',
    } as RequestInit)

    expect(await readJsonObject(request, 4096)).toEqual({ ok: false, code: 'payload_too_large' })
  })

  it.each([
    ['an array', '[1,2]'],
    ['a string', '"text"'],
    ['null', 'null'],
    ['broken JSON', '{'],
  ])('refuses %s', async (_case, body) => {
    expect(
      await readJsonObject(requestWith({ 'Content-Type': 'application/json' }, body), 4096),
    ).toEqual({
      ok: false,
      code: 'invalid_request',
    })
  })

  it('refuses another media type', async () => {
    expect(await readJsonObject(requestWith({ 'Content-Type': 'text/plain' }, '{}'), 4096)).toEqual(
      {
        ok: false,
        code: 'unsupported_media_type',
      },
    )
  })
})

describe('hasExactKeys', () => {
  it('accepts exactly the named keys and nothing more', () => {
    expect(hasExactKeys({ alias: 'a', password: 'b' }, ['alias', 'password'])).toBe(true)
    expect(hasExactKeys({ alias: 'a' }, ['alias', 'password'])).toBe(false)
    expect(hasExactKeys({ alias: 'a', password: 'b', extra: 1 }, ['alias', 'password'])).toBe(false)
  })
})
