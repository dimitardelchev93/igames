import { expect, test, type Locator } from '@playwright/test'

import { gallerySection, openGalleryAt } from '../../helpers/gallery'

/**
 * Scrolls the rail so that the first link that reaches under the end fade
 * starts 40 px before the fade, and returns that link and a point on it under
 * the fade: a press there is the case that a correction of the focus breaks,
 * because the link leaves the point before the release.
 */
async function placePartlyCoveredLink(
  rail: Locator,
): Promise<Readonly<{ index: number; href: string; x: number; y: number; hit: boolean }>> {
  return rail.evaluate((track) => {
    const fadeStart = () =>
      track.getBoundingClientRect().right -
      (Number.parseFloat(getComputedStyle(track).scrollPaddingInlineEnd) || 0)
    const links = Array.from(track.querySelectorAll('a'))
    const index = links.findIndex((link) => link.getBoundingClientRect().right > fadeStart())
    const link = links[index]
    if (!link) return { index, href: '', x: 0, y: 0, hit: false }
    track.scrollLeft += Math.round(link.getBoundingClientRect().left - (fadeStart() - 40))
    const box = link.getBoundingClientRect()
    const x = Math.min(fadeStart() + 10, box.right - 4, track.getBoundingClientRect().right - 4)
    const y = box.top + box.height / 2
    return {
      index,
      href: link.getAttribute('href') ?? '',
      x,
      y,
      hit: link.contains(document.elementFromPoint(x, y)),
    }
  })
}

/** A person holds a press for about 100 ms; a focus scroll runs within that time. */
function holdPress(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 100)
  })
}

test.describe('Rail', () => {
  for (const width of [1600, 402]) {
    test(`a plain click under the fade on a link that the fade covers in part reaches the link at ${width} px`, async ({
      page,
    }) => {
      await openGalleryAt(page, { width, height: 900 })
      const rail = gallerySection(page, 'Rail').getByRole('list', {
        name: 'sample rail with two fades',
      })
      await rail.scrollIntoViewIfNeeded()
      const { index, href, x, y, hit } = await placePartlyCoveredLink(rail)
      expect(index).toBeGreaterThan(0)
      expect(hit).toBe(true)
      const scrollLeft = await rail.evaluate((track) => track.scrollLeft)

      await page.mouse.move(x, y)
      await page.mouse.down()
      await holdPress()
      await page.mouse.up()

      await expect(page).toHaveURL(new RegExp(`${href}$`))
      expect(await rail.evaluate((track) => track.scrollLeft)).toBe(scrollLeft)
    })
  }

  for (const width of [1600, 402]) {
    test(`centres the dots below the row and adds no height below them at ${width} px`, async ({
      page,
    }) => {
      await openGalleryAt(page, { width, height: 900 })
      const rail = gallerySection(page, 'Rail').getByRole('list', {
        name: 'sample rail with dots',
        exact: true,
      })
      await rail.scrollIntoViewIfNeeded()

      const layout = await rail.evaluate((track) => {
        const wrapper = track.parentElement?.parentElement
        const dots = wrapper?.querySelector(':scope > [role="group"]')
        if (!wrapper || !dots) return null
        const outer = wrapper.getBoundingClientRect()
        const box = dots.getBoundingClientRect()
        return {
          display: getComputedStyle(dots).display,
          centreOffset: (box.left + box.right) / 2 - (outer.left + outer.right) / 2,
          spaceBelow: outer.bottom - box.bottom,
        }
      })

      expect(layout?.display).toBe('flex')
      expect(Math.abs(layout?.centreOffset ?? Infinity)).toBeLessThanOrEqual(1)
      expect(layout?.spaceBelow).toBeCloseTo(0, 0)
    })
  }
})
