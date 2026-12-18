import { render, screen, within } from '@testing-library/react'

import { mainContentId } from '@/config/landmarks'

import GlobalNotFound, { generateMetadata } from '../global-not-found'
import type * as SiteFooterStandIn from './SiteFooterStandIn'

const mockHeaders = jest.fn<Promise<Headers>, []>()

jest.mock('next/headers', () => ({ headers: () => mockHeaders() }))
jest.mock('@/features/footer/components/SiteFooter', () =>
  jest.requireActual<typeof SiteFooterStandIn>('./SiteFooterStandIn'),
)

function requestIn(language: string | undefined) {
  const headers = new Headers()
  if (language) headers.set('x-igames-language', language)
  mockHeaders.mockResolvedValue(headers)
}

/**
 * The page renders its own document element. The test renders its body
 * content and reads the language from the document element that it returns.
 */
async function renderNotFound() {
  const documentElement = await GlobalNotFound()
  const { lang, children: bodyElement } = documentElement.props as {
    lang: string
    children: React.ReactElement<{ children: React.ReactNode }>
  }
  const { children: bodyContent } = bodyElement.props
  render(<>{bodyContent}</>)
  return lang
}

describe('Global not-found page', () => {
  it('gives the skip link its target', async () => {
    requestIn('en')
    await renderNotFound()

    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', mainContentId)
    expect(main).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      `#${mainContentId}`,
    )
  })

  it('names the problem in English and links back to the games', async () => {
    requestIn('en')
    expect(await renderNotFound()).toBe('en')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found')
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Back to Casino Games' }),
    ).toHaveAttribute('href', '/casino')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer in en')
    expect(await generateMetadata()).toEqual({
      title: 'Page not found',
      description: 'Browse the games catalogue.',
    })
  })

  it('speaks Finnish for a Finnish address', async () => {
    requestIn('fi')
    expect(await renderNotFound()).toBe('fi')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sivua ei löytynyt')
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Takaisin kasinopeleihin' }),
    ).toHaveAttribute('href', '/fi/casino')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer in fi')
    expect((await generateMetadata()).title).toBe('Sivua ei löytynyt')
  })

  it('is English when the proxy did not pass a language', async () => {
    requestIn(undefined)
    expect(await renderNotFound()).toBe('en')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found')
  })
})
