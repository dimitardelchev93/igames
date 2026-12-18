import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { chromiumOnlyTag } from '../helpers/tags'

/**
 * The App Router serves each icon file of `src/app/` and writes its link into
 * the document head. The engines read the same head, so one engine is enough.
 */
const siteIcons = [
  { file: 'favicon.ico', rel: 'icon', type: 'image/x-icon', contentType: 'image/x-icon' },
  { file: 'icon.svg', rel: 'icon', type: 'image/svg+xml', contentType: 'image/svg+xml' },
  { file: 'apple-icon.png', rel: 'apple-touch-icon', type: 'image/png', contentType: 'image/png' },
] as const

function readSourceIcon(file: string): Promise<Buffer> {
  return readFile(path.join(process.cwd(), 'src', 'app', file))
}

test.describe('Site icons', { tag: [chromiumOnlyTag] }, () => {
  for (const { path: pagePath, status } of [
    { path: '/', status: 200 },
    { path: '/fi', status: 200 },
    { path: '/missing-page', status: 404 },
    { path: '/fi/missing-page', status: 404 },
  ]) {
    test(`links each icon once in the head of ${pagePath}`, async ({ page, request }) => {
      const response = await page.goto(pagePath)
      expect(response?.status()).toBe(status)

      const iconLinks = await page
        .locator('head link[rel="icon"], head link[rel="apple-touch-icon"]')
        .evaluateAll((links) =>
          links.map((link) => ({
            rel: link.getAttribute('rel'),
            href: link.getAttribute('href') ?? '',
            type: link.getAttribute('type'),
          })),
        )

      expect(iconLinks).toHaveLength(siteIcons.length)
      expect(new Set(iconLinks.map(({ href }) => href)).size).toBe(siteIcons.length)

      for (const { file, rel, type, contentType } of siteIcons) {
        const link = iconLinks.find(({ href }) => href.startsWith(`/${file}`))
        expect(link, `link for ${file}`).toMatchObject({ rel, type })

        const iconResponse = await request.get(link?.href ?? '')
        expect(iconResponse.status()).toBe(200)
        expect(iconResponse.headers()['content-type']).toBe(contentType)
        expect(Buffer.compare(await iconResponse.body(), await readSourceIcon(file))).toBe(0)
      }
    })
  }

  for (const { file, contentType } of siteIcons) {
    test(`serves /${file} directly`, async ({ request }) => {
      const iconResponse = await request.get(`/${file}`)
      expect(iconResponse.status()).toBe(200)
      expect(iconResponse.headers()['content-type']).toBe(contentType)
      expect(Buffer.compare(await iconResponse.body(), await readSourceIcon(file))).toBe(0)
    })
  }
})
