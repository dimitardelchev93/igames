import { mergeRepeatedSlashesScript } from '../addressCleanup'

function runCleanup() {
  const script = document.createElement('script')
  script.textContent = mergeRepeatedSlashesScript
  document.head.append(script)
  script.remove()
}

function visit(address: string) {
  window.history.replaceState(null, '', `${window.location.origin}${address}`)
}

describe('mergeRepeatedSlashesScript', () => {
  afterEach(() => visit('/'))

  it.each([
    ['//example.org', '/example.org'],
    ['/fi//2130706433', '/fi/2130706433'],
    ['///fi///casino//?sort=new#games', '/fi/casino/?sort=new#games'],
  ])('changes %s to %s on this site', (address, expected) => {
    visit(address)

    runCleanup()

    expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(
      expected,
    )
  })

  it('leaves an address with single slashes as it is', () => {
    visit('/fi/casino?sort=new#games')
    const entries = window.history.length

    runCleanup()

    expect(window.location.href).toBe(`${window.location.origin}/fi/casino?sort=new#games`)
    expect(window.history.length).toBe(entries)
  })
})
