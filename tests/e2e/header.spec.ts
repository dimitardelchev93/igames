import { expect, test, type Locator, type Page } from '@playwright/test'

import { scrollLockAttribute } from '../../src/components/ui/scrollLock'
import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { setWindowSize } from '../helpers/layout'
import { representativeSizes } from '../helpers/representative-sizes'
import { gamesPagePath, siteRoutes } from '../helpers/routes'
import { ownViewportTag } from '../helpers/tags'

const dictionaries = { en: englishDictionary, fi: finnishDictionary } as const

const fullHeaderSize = { width: 1300, height: 900 } as const
const compactHeaderSize = representativeSizes.tablet

async function openAt(page: Page, path: string, size: Readonly<{ width: number; height: number }>) {
  await setWindowSize(page, size.width, size.height)
  await page.goto(path)
  await waitForHydration(page)
}

function banner(page: Page): Locator {
  return page.getByRole('banner')
}

/**
 * The open panel with this name: a popover of the row, not the drawer.
 */
function rowPanel(page: Page, name: string): Locator {
  return page.locator('header [role="dialog"]').and(page.getByRole('dialog', { name, exact: true }))
}

/**
 * Whether the box of the element is inside the window.
 */
async function isInsideWindow(element: Locator): Promise<boolean> {
  return element.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const root = document.documentElement
    return (
      box.left >= 0 &&
      box.top >= 0 &&
      box.right <= root.clientWidth + 0.5 &&
      box.bottom <= window.innerHeight + 0.5
    )
  })
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test.describe('Header on each page', { tag: [ownViewportTag] }, () => {
  for (const route of siteRoutes) {
    test(`${route.name} has the navigation row, with the strip on the Games page only`, async ({
      page,
    }) => {
      const { header, common } = dictionaries[route.language]
      await openAt(page, route.path, fullHeaderSize)

      const navigation = banner(page).getByRole('navigation', {
        name: header.primaryNavigation,
        exact: true,
      })
      const links = navigation.getByRole('link')
      await expect(links).toHaveText([
        header.casino,
        common.pageNames.sports,
        common.pageNames.liveCasino,
        common.pageNames.rewards,
      ])
      const current = navigation.locator('[aria-current="page"]')
      const currentHrefs = await current.evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('href')),
      )
      const linkHrefs = await links.evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('href')),
      )
      expect(currentHrefs).toEqual(linkHrefs.filter((href) => href === route.path))
      await expect(
        banner(page).getByRole('link', { name: header.homeLink.replace('{brand}', 'Test') }),
      ).toBeVisible()

      await expect(banner(page).getByRole('progressbar')).toHaveCount(0)
      await expect(page.getByRole('banner')).toHaveCount(1)
    })
  }
})

test.describe('Header on the Games state route', { tag: [ownViewportTag] }, () => {
  for (const [language, prefix] of [
    ['en', ''],
    ['fi', '/fi'],
  ] as const) {
    test(`${language}: an address with catalogue parameters shows the row and no level strip`, async ({
      page,
    }) => {
      const { header } = dictionaries[language]
      await openAt(page, `${prefix}${gamesPagePath}?category=jackpots`, fullHeaderSize)

      await expect(
        banner(page)
          .getByRole('navigation', { name: header.primaryNavigation, exact: true })
          .locator('[aria-current="page"]'),
      ).toHaveAttribute('href', `${prefix}${gamesPagePath}`)
      await expect(banner(page).getByRole('progressbar')).toHaveCount(0)
    })
  }
})

test.describe('Header panels in the full row', { tag: [ownViewportTag] }, () => {
  test('a list opens below its button, shows its empty text and closes with Escape', async ({
    page,
  }) => {
    await openAt(page, gamesPagePath, fullHeaderSize)
    const rewards = banner(page).getByRole('button', { name: 'Rewards', exact: true })

    await rewards.click()

    const panel = rowPanel(page, 'Rewards')
    await expect(panel).toBeVisible()
    await expect(panel.getByText(englishDictionary.header.rewardsEmpty)).toBeVisible()
    const trigger = banner(page).getByRole('button', { name: 'Rewards', exact: true })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(await isInsideWindow(panel)).toBe(true)
    const [panelBox, triggerBox] = await Promise.all([panel.boundingBox(), trigger.boundingBox()])
    expect(panelBox && triggerBox && panelBox.y).toBeGreaterThan(
      (triggerBox?.y ?? 0) + (triggerBox?.height ?? 0),
    )
    await expect(
      banner(page).getByRole('button', { name: 'Info centre', exact: true }),
    ).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('the keyboard opens a panel, moves into it, and focus returns to its button', async ({
    page,
  }) => {
    await openAt(page, gamesPagePath, fullHeaderSize)
    const rewards = banner(page).getByRole('button', { name: 'Rewards', exact: true })
    await rewards.focus()

    await page.keyboard.press('Enter')
    const panel = rowPanel(page, 'Rewards')
    await expect(panel).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(panel.getByRole('link', { name: 'Open Rewards' })).toBeFocused()
    await page.keyboard.press('Escape')

    await expect(panel).toBeHidden()
    await expect(banner(page).getByRole('button', { name: 'Rewards', exact: true })).toBeFocused()
  })

  test('without the popover API the panels open, close and dismiss from script', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const prototype = HTMLElement.prototype as unknown as Record<string, unknown>
      delete prototype.showPopover
      delete prototype.hidePopover
      delete prototype.togglePopover
    })
    await openAt(page, gamesPagePath, fullHeaderSize)
    const rewards = banner(page).getByRole('button', { name: 'Rewards', exact: true })

    await rewards.click()
    const panel = rowPanel(page, 'Rewards')
    await expect(panel).toBeVisible()
    expect(await isInsideWindow(panel)).toBe(true)
    await panel.getByRole('link', { name: 'Open Rewards' }).focus()
    await page.keyboard.press('Escape')
    const trigger = banner(page).getByRole('button', { name: 'Rewards', exact: true })
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(panel).toBeVisible()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(panel).toBeHidden()
  })
})

test.describe('Phone menu', { tag: [ownViewportTag] }, () => {
  for (const [sizeName, size] of [
    ['phone', representativeSizes.phone],
    ['tablet', representativeSizes.tablet],
  ] as const) {
    test(`opens on a ${sizeName} with the links, the actions and Deposit`, async ({ page }) => {
      await openAt(page, gamesPagePath, size)
      const menuButton = banner(page).getByRole('button', { name: 'Menu', exact: true })

      await menuButton.click()

      const menu = page.getByRole('dialog', { name: 'Menu', exact: true })
      await expect(menu).toBeVisible()
      await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
      await expect(menu.getByRole('navigation').getByRole('link')).toHaveText([
        'Casino',
        'Sports',
        'Live casino',
        'Rewards',
      ])
      await expect(menu.getByRole('button', { name: 'Rewards', exact: true })).toBeVisible()
      await expect(menu.getByRole('link', { name: 'Deposit' })).toBeVisible()
      await expect(menu.getByRole('button', { name: 'My account' })).toHaveCount(0)
      expect(await horizontalOverflow(page)).toBe(0)

      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
      await expect(menuButton).toBeFocused()
    })
  }

  test('shows a panel as a view of the same drawer and goes back', async ({ page }) => {
    await openAt(page, gamesPagePath, representativeSizes.phone)
    await banner(page).getByRole('button', { name: 'Menu', exact: true }).click()

    await page
      .getByRole('dialog', { name: 'Menu', exact: true })
      .getByRole('button', { name: 'Info centre', exact: true })
      .click()

    const view = page.getByRole('dialog', { name: 'Info centre', exact: true })
    await expect(view).toBeVisible()
    await expect(view.getByText(englishDictionary.header.infoCentreEmpty)).toBeVisible()
    const back = view.getByRole('button', { name: 'Back to menu' })
    await expect(back).toBeFocused()
    await expect(page.locator('dialog[open]')).toHaveCount(1)

    await back.click()
    await expect(
      page
        .getByRole('dialog', { name: 'Menu', exact: true })
        .getByRole('button', { name: 'Info centre', exact: true }),
    ).toBeVisible()
  })

  test('a link of the menu goes to its page in the language of the page', async ({ page }) => {
    await openAt(page, `/fi${gamesPagePath}`, representativeSizes.phone)
    await banner(page).getByRole('button', { name: 'Valikko', exact: true }).click()

    await page
      .getByRole('dialog', { name: 'Valikko', exact: true })
      .getByRole('link', { name: 'Urheilu' })
      .click()

    await expect(page).toHaveURL(/\/fi\/sports$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Urheilu' })).toBeVisible()
  })
})

test.describe('Header across a resize', { tag: [ownViewportTag] }, () => {
  test('an open menu closes when the full row shows, and focus stays in the row', async ({
    page,
  }) => {
    await openAt(page, gamesPagePath, compactHeaderSize)
    await banner(page).getByRole('button', { name: 'Menu', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Menu', exact: true })).toBeVisible()

    await setWindowSize(page, fullHeaderSize.width, fullHeaderSize.height)

    await expect(page.getByRole('dialog', { name: 'Menu', exact: true })).toBeHidden()
    await expect(page.locator('html')).not.toHaveAttribute(scrollLockAttribute)
    expect(
      await page.evaluate(() => {
        const active = document.activeElement
        return (
          active !== null && active.closest('header') !== null && active.getClientRects().length > 0
        )
      }),
    ).toBe(true)
  })

  test('an open panel closes when its button leaves the row, and focus goes to the menu button', async ({
    page,
  }) => {
    await openAt(page, gamesPagePath, fullHeaderSize)
    await banner(page).getByRole('button', { name: 'Wheel', exact: true }).click()
    await expect(rowPanel(page, 'Daily wheel')).toBeVisible()

    await setWindowSize(page, compactHeaderSize.width, compactHeaderSize.height)

    await expect(rowPanel(page, 'Daily wheel')).toBeHidden()
    await expect(banner(page).getByRole('button', { name: 'Menu', exact: true })).toBeFocused()
  })
})

test.describe('Header panels with scripts off', { tag: [ownViewportTag] }, () => {
  /**
   * With scripts off, Playwright cannot run code in the page: the test sets
   * the window and reads the panel box from outside.
   */
  test.use({ javaScriptEnabled: false })

  test('the server HTML opens a panel from its button, and Escape closes it', async ({ page }) => {
    await page.setViewportSize(fullHeaderSize)
    await page.goto(gamesPagePath)
    const panel = rowPanel(page, 'Rewards')
    await expect(panel).toBeHidden()

    await banner(page).getByRole('button', { name: 'Rewards', exact: true }).click()

    await expect(panel).toBeVisible()
    await expect(panel.getByText(englishDictionary.header.rewardsEmpty)).toBeVisible()
    const box = await panel.boundingBox()
    expect(box).not.toBeNull()
    expect(box && box.x >= 0 && box.y >= 0).toBe(true)
    expect(box && box.x + box.width <= fullHeaderSize.width).toBe(true)
    expect(box && box.y + box.height <= fullHeaderSize.height).toBe(true)
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
  })
})
