import { expect, test, type Page } from '@playwright/test'

import { findAccessibilityViolations } from '../helpers/accessibility'
import { gamesPagePath, releaseCheckedPath, releaseCheckedText } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const languageCookie = 'igames-language'

async function readLanguageCookie(page: Page) {
  const cookies = await page.context().cookies()
  return cookies.find(({ name }) => name === languageCookie)
}

function switchRegion(page: Page, name: 'Language' | 'Kieli') {
  return page.getByRole('navigation', { name })
}

test.describe('Language addresses', { tag: [chromiumOnlyTag] }, () => {
  test('serves the English home page at / with the release text and no cookie', async ({
    request,
  }) => {
    const response = await request.get(releaseCheckedPath, { maxRedirects: 0 })

    expect(response.status()).toBe(200)
    expect(response.headers()['set-cookie']).toBeUndefined()
    const html = await response.text()
    expect(html).toContain('<html lang="en"')
    expect(html).toContain(releaseCheckedText)
  })

  test('serves the Finnish home page at /fi', async ({ request }) => {
    const response = await request.get('/fi', { maxRedirects: 0 })

    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('<html lang="fi"')
    expect(html).toContain('Etusivu')
  })

  for (const [path, target] of [
    ['/en', '/'],
    ['/en/casino?sort=new', '/casino?sort=new'],
  ] as const) {
    test(`redirects ${path} permanently to ${target}`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 })

      expect(response.status()).toBe(308)
      expect(response.headers().location).toBe(target)
    })
  }

  test('keeps the API and the health answer outside the language routes', async ({ request }) => {
    const response = await request.get('/api/health', { maxRedirects: 0 })

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })
})

const notFoundCases = [
  {
    path: '/missing-page',
    lang: 'en',
    heading: 'Page not found',
    back: 'Back to Casino Games',
    href: '/casino',
  },
  {
    path: '/fi/missing-page',
    lang: 'fi',
    heading: 'Sivua ei löytynyt',
    back: 'Takaisin kasinopeleihin',
    href: '/fi/casino',
  },
  {
    path: '/a/b/c',
    lang: 'en',
    heading: 'Page not found',
    back: 'Back to Casino Games',
    href: '/casino',
  },
  {
    path: '/fi/a/b/c',
    lang: 'fi',
    heading: 'Sivua ei löytynyt',
    back: 'Takaisin kasinopeleihin',
    href: '/fi/casino',
  },
  {
    path: '/en/missing-page',
    lang: 'en',
    heading: 'Page not found',
    back: 'Back to Casino Games',
    href: '/casino',
  },
] as const

test.describe('Not-found pages', () => {
  for (const { path, lang, heading, back, href } of notFoundCases) {
    test(`answers ${path} with 404 in the frame, in ${lang}`, async ({ page }) => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(404)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      await expect(page.getByRole('main').getByRole('link', { name: back })).toHaveAttribute(
        'href',
        href,
      )
      await expect(page.getByRole('contentinfo')).toBeVisible()
      await expect(switchRegion(page, lang === 'fi' ? 'Kieli' : 'Language')).toBeVisible()
    })
  }

  test('passes the automated rules on the Finnish not-found page', async ({ page }) => {
    await page.goto('/fi/missing-page')

    expect(await findAccessibilityViolations(page)).toEqual([])
  })

  test.describe('without JavaScript', { tag: [chromiumOnlyTag] }, () => {
    test.use({ javaScriptEnabled: false })

    test('renders the Finnish not-found page on the server', async ({ page }) => {
      const response = await page.goto('/fi/a/b/c')

      expect(response?.status()).toBe(404)
      await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sivua ei löytynyt')
      await expect(page.getByRole('contentinfo')).toBeVisible()
    })
  })

  test(
    'ignores a language header from the client',
    { tag: [chromiumOnlyTag] },
    async ({ request }) => {
      const response = await request.get('/missing-page', {
        headers: { 'x-igames-language': 'fi' },
      })

      expect(response.status()).toBe(404)
      const html = await response.text()
      expect(html).toContain('<html lang="en"')
      expect(html).toContain('Page not found')
    },
  )
})

test.describe('Language switch', () => {
  test('changes the language of the page and keeps the address and focus', async ({ page }) => {
    await page.goto(`${gamesPagePath}?sort=new#games`)
    const suomi = switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' })
    await page.evaluate(() => {
      Object.assign(window, { languageSwitchProbe: true })
    })

    await suomi.focus()
    await page.keyboard.press('Enter')

    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
    await expect(page).toHaveURL(/\/fi\/casino\?sort=new#games$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kasinopelit')
    const after = await page.evaluate(() => ({
      sameDocument: 'languageSwitchProbe' in window,
      storage: localStorage.length + sessionStorage.length,
    }))
    expect(after.sameDocument).toBe(true)
    expect(after.storage).toBe(0)
    await expect(switchRegion(page, 'Kieli').getByRole('link', { name: 'Suomi' })).toBeFocused()
    await expect(switchRegion(page, 'Kieli').getByRole('link', { name: 'Suomi' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(await readLanguageCookie(page)).toMatchObject({
      value: 'fi',
      httpOnly: false,
      sameSite: 'Lax',
      path: '/',
    })

    await switchRegion(page, 'Kieli').getByRole('link', { name: 'English' }).click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page).toHaveURL(/\/casino\?sort=new#games$/)
    expect((await readLanguageCookie(page))?.value).toBe('en')
  })

  /**
   * An address without a hash: the router keeps the position for an address
   * with a hash by itself, so only this case shows that the switch keeps it.
   * The Finnish column above the switch is taller, so an engine keeps either
   * the same scroll offset (Chromium, Firefox) or the chosen link at the same
   * place on the screen (WebKit). Each keeps the reader at the switch; a page
   * that goes back to the top fails both.
   */
  test('keeps the scroll position', { tag: [ownViewportTag] }, async ({ page }) => {
    await page.setViewportSize({ width: 402, height: 600 })
    await page.goto('/faq?sort=new')
    const suomi = switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' })
    await suomi.scrollIntoViewIfNeeded()
    const scrollBefore = await page.evaluate(() => window.scrollY)
    const linkTopBefore = (await suomi.boundingBox())?.y ?? Number.NaN
    expect(scrollBefore).toBeGreaterThan(0)

    await suomi.click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
    await expect(page).toHaveURL(/\/fi\/faq\?sort=new$/)
    const chosen = switchRegion(page, 'Kieli').getByRole('link', { name: 'Suomi' })
    await expect(chosen).toBeInViewport()
    await expect
      .poll(async () => {
        const scrollAfter = await page.evaluate(() => window.scrollY)
        const linkTopAfter = (await chosen.boundingBox())?.y ?? Number.NaN
        return (
          Math.abs(scrollAfter - scrollBefore) <= 1 || Math.abs(linkTopAfter - linkTopBefore) <= 1
        )
      })
      .toBe(true)
  })

  test('sends a later typed visit to / to the remembered Finnish page', async ({ page }) => {
    await page.goto('/faq')
    await switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')

    const laterVisit = await page.context().newPage()
    await laterVisit.goto('/')

    await expect(laterVisit).toHaveURL(/\/fi$/)
    await expect(laterVisit.locator('html')).toHaveAttribute('lang', 'fi')
  })

  test('passes the automated rules on the Finnish Games page', async ({ page }) => {
    await page.goto('/fi/casino')

    expect(await findAccessibilityViolations(page)).toEqual([])
  })

  test.describe('without JavaScript', { tag: [chromiumOnlyTag] }, () => {
    test.use({ javaScriptEnabled: false })

    test('is a normal link that writes the cookie on the server', async ({ page }) => {
      await page.goto('/faq')
      await switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' }).click()

      await expect(page).toHaveURL(/\/fi\/faq$/)
      await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
      expect(await readLanguageCookie(page)).toMatchObject({ value: 'fi', httpOnly: false })

      await switchRegion(page, 'Kieli').getByRole('link', { name: 'English' }).click()

      await expect(page).toHaveURL(/\/faq$/)
      expect((await readLanguageCookie(page))?.value).toBe('en')
    })
  })
})

/**
 * An address with repeated slashes after the origin: a browser reads a path
 * that starts with `//` as an address on another site, so the switch and
 * the router must never receive one. The live front merges repeated slashes
 * before a request reaches the server, and the browser keeps the address as
 * typed; `serveLikeTheLiveFront` gives the same answers here, where the
 * server alone would redirect to the merged path.
 */
test.describe('Addresses with repeated slashes', () => {
  function serveLikeTheLiveFront(page: Page, origin: string) {
    const otherSiteRequests: string[] = []
    void page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) {
        otherSiteRequests.push(url.href)
        return route.abort()
      }
      if (!url.pathname.includes('//')) return route.fallback()
      url.pathname = url.pathname.replace(/\/{2,}/g, '/')
      const response = await route.fetch({ url: url.href, maxRedirects: 0 })
      return route.fulfill({ response })
    })
    return otherSiteRequests
  }

  function collectFaults(page: Page) {
    const faults: string[] = []
    page.on('pageerror', (error) => faults.push(`page error: ${error.message}`))
    page.on('response', (response) => {
      if (response.status() >= 500) faults.push(`${response.status()} ${response.url()}`)
    })
    return faults
  }

  test('keeps a click on the language choice on the site', async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? '').origin
    const otherSiteRequests = serveLikeTheLiveFront(page, origin)
    const faults = collectFaults(page)
    await page.goto(`${origin}/fi//2130706433`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')

    await switchRegion(page, 'Kieli').getByRole('link', { name: 'English' }).click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(new URL(page.url()).origin).toBe(origin)
    expect(new URL(page.url()).pathname).not.toMatch(/^\/[/\\]/)
    expect(otherSiteRequests).toEqual([])
    expect(faults).toEqual([])
  })

  test('shows a working not-found page at an address that starts with two slashes', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? '').origin
    const otherSiteRequests = serveLikeTheLiveFront(page, origin)
    const faults = collectFaults(page)

    const response = await page.goto(`${origin}//example.org`)

    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
    await switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
    expect(new URL(page.url()).origin).toBe(origin)
    expect(otherSiteRequests).toEqual([])
    expect(faults).toEqual([])
  })

  test('loads a page at an address that starts with two slashes', async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? '').origin
    const otherSiteRequests = serveLikeTheLiveFront(page, origin)
    const faults = collectFaults(page)

    await page.goto(`${origin}//casino?sort=new`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Casino Games')
    await expect(page).toHaveURL(`${origin}/casino?sort=new`)
    await switchRegion(page, 'Language').getByRole('link', { name: 'Suomi' }).click()
    await expect(page).toHaveURL(`${origin}/fi/casino?sort=new`)
    expect(otherSiteRequests).toEqual([])
    expect(faults).toEqual([])
  })

  test('changes the language of the not-found page at an address with a dot', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? '').origin
    const otherSiteRequests = serveLikeTheLiveFront(page, origin)
    const faults = collectFaults(page)
    const response = await page.goto(`${origin}/fi//example.org`)
    expect(response?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sivua ei löytynyt')

    await switchRegion(page, 'Kieli').getByRole('link', { name: 'English' }).click()

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page).toHaveURL(`${origin}/example.org`)
    expect(otherSiteRequests).toEqual([])
    expect(faults).toEqual([])
  })
})
