import { logAccountsFault } from '../accountsLog'

describe('logAccountsFault', () => {
  const lines: string[] = []

  beforeEach(() => {
    lines.length = 0
    jest.spyOn(console, 'warn').mockImplementation((...parts: unknown[]) => {
      lines.push(parts.map(String).join(' '))
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('logs the error class name and never the error message', () => {
    logAccountsFault('request', new TypeError('alias demo-tester and token abc'))
    expect(lines).toEqual(['[accounts] request failed: TypeError'])
  })

  it('logs unknown for a thrown value that is not an error', () => {
    logAccountsFault('maintenance', 'password text')
    expect(lines).toEqual(['[accounts] maintenance failed: unknown'])
  })
})
