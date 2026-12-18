import { screen } from '@testing-library/react'

import GamesPage, { generateMetadata } from '../[lang]/casino/page'

import { renderInLayout } from './layoutRender'
import { pageProps } from './pageProps'
import type * as SiteFooterStandIn from './SiteFooterStandIn'

jest.mock('@/features/footer/components/SiteFooter', () =>
  jest.requireActual<typeof SiteFooterStandIn>('./SiteFooterStandIn'),
)

jest.mock('@/features/providers/components/ProvidersPanel', () => ({
  ProvidersPanel: ({ language }: { language: string }) => <p>Providers panel in {language}</p>,
}))

describe('Games page route', () => {
  it.each([
    ['en', 'Casino Games'],
    ['fi', 'Kasinopelit'],
  ] as const)(
    'shows the page name in %s as the only level-one heading inside main',
    async (lang, name) => {
      renderInLayout(await GamesPage(pageProps({ lang })), lang)

      const headings = screen.getAllByRole('heading', { level: 1 })
      expect(headings).toHaveLength(1)
      expect(headings[0]).toHaveTextContent(name)
      expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
      expect(await generateMetadata(pageProps({ lang }))).toEqual({ title: name })
    },
  )

  it('puts the site footer in the footer landmark', async () => {
    renderInLayout(await GamesPage(pageProps({ lang: 'en' })), 'en')

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })

  it.each(['en', 'fi'] as const)(
    'puts the providers panel in %s above the site footer',
    async (lang) => {
      renderInLayout(await GamesPage(pageProps({ lang })), lang)

      const footer = screen.getByRole('contentinfo')
      expect(footer).toHaveTextContent(`Providers panel in ${lang}`)
      expect(footer.textContent?.indexOf('Providers panel')).toBeLessThan(
        footer.textContent?.indexOf('Site footer') ?? 0,
      )
    },
  )
})
