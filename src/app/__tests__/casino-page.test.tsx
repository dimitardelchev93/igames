import { render, screen } from '@testing-library/react'

import GamesPage, { generateMetadata } from '../[lang]/casino/page'

import { pageProps } from './pageProps'
import type * as SiteFooterStandIn from './SiteFooterStandIn'

jest.mock('@/features/footer/components/SiteFooter', () =>
  jest.requireActual<typeof SiteFooterStandIn>('./SiteFooterStandIn'),
)

describe('Games page route', () => {
  it.each([
    ['en', 'Casino Games'],
    ['fi', 'Kasinopelit'],
  ])('shows the page name in %s as the only level-one heading inside main', async (lang, name) => {
    render(await GamesPage(pageProps({ lang })))

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent(name)
    expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
    expect(await generateMetadata(pageProps({ lang }))).toEqual({ title: name })
  })

  it('puts the site footer in the footer landmark', async () => {
    render(await GamesPage(pageProps({ lang: 'en' })))

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })
})
