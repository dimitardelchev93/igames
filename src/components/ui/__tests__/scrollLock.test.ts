import { lockDocumentScroll, scrollLockAttribute } from '../scrollLock'

describe('lockDocumentScroll', () => {
  it('locks until the last lock ends and ignores a second unlock', () => {
    const root = document.documentElement
    const unlockFirst = lockDocumentScroll()
    const unlockSecond = lockDocumentScroll()
    expect(root).toHaveAttribute(scrollLockAttribute)

    unlockFirst()
    unlockFirst()
    expect(root).toHaveAttribute(scrollLockAttribute)

    unlockSecond()
    expect(root).not.toHaveAttribute(scrollLockAttribute)
  })
})
