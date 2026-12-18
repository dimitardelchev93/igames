import { screen } from '@testing-library/react'

import HomeRoute, { generateMetadata } from '../[lang]/page'

import { renderInLayout } from './layoutRender'
import { pageProps } from './pageProps'
import type * as SiteFooterStandIn from './SiteFooterStandIn'

jest.mock('@/features/footer/components/SiteFooter', () =>
  jest.requireActual<typeof SiteFooterStandIn>('./SiteFooterStandIn'),
)

describe('Home page route', () => {
  it('shows Homepage as the only level-one heading inside main', async () => {
    renderInLayout(await HomeRoute(pageProps({ lang: 'en' })), 'en')

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Homepage')
    expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
    expect(await generateMetadata(pageProps({ lang: 'en' }))).toEqual({ title: 'Homepage' })
  })

  it('links to the Games page with the words Casino Games', async () => {
    renderInLayout(await HomeRoute(pageProps({ lang: 'en' })), 'en')

    expect(screen.getByRole('link', { name: 'Casino Games' })).toHaveAttribute('href', '/casino')
  })

  it('gives the Finnish page Finnish names and Finnish addresses', async () => {
    renderInLayout(await HomeRoute(pageProps({ lang: 'fi' })), 'fi')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Etusivu')
    expect(screen.getByRole('link', { name: 'Kasinopelit' })).toHaveAttribute('href', '/fi/casino')
  })

  it('puts the site footer in the footer landmark', async () => {
    renderInLayout(await HomeRoute(pageProps({ lang: 'en' })), 'en')

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })

  it('refuses a segment that is not a language', async () => {
    await expect(HomeRoute(pageProps({ lang: 'de' }))).rejects.toThrow()
  })
})
