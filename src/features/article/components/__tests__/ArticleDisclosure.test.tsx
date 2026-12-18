import { fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import { ArticleDisclosure } from '../ArticleDisclosure'

function showDisclosure(initiallyOpen: boolean) {
  render(
    <ArticleDisclosure
      className="more"
      summaryClassName="readMore"
      summary="Read More"
      initiallyOpen={initiallyOpen}
    >
      <p>More text</p>
    </ArticleDisclosure>,
  )
  const summary = screen.getByText('Read More')
  const details = screen.getByRole<HTMLDetailsElement>('group')
  return { summary, details }
}

/** The summary is 600 px down while the text is open and 200 px down when it is closed. */
function placeSummary(summary: HTMLElement, details: HTMLDetailsElement) {
  summary.getBoundingClientRect = () => ({ top: details.open ? 600 : 200 }) as DOMRect
}

describe('the article disclosure', () => {
  let scrollBy: jest.Mock

  beforeEach(() => {
    scrollBy = jest.fn()
    window.scrollBy = scrollBy as typeof window.scrollBy
  })

  it('is a native disclosure in the server HTML', () => {
    const view = renderToString(
      <ArticleDisclosure
        className="more"
        summaryClassName="readMore"
        summary="Read More"
        initiallyOpen
      >
        <p>More text</p>
      </ArticleDisclosure>,
    )

    expect(view).toContain(
      '<details class="more" open=""><summary class="readMore">Read More</summary>',
    )
  })

  it('opens with no scroll', () => {
    const { summary, details } = showDisclosure(false)
    placeSummary(summary, details)

    fireEvent.click(summary)

    expect(details.open).toBe(true)
    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('closes and scrolls the page so the summary stays where it was pressed', () => {
    const { summary, details } = showDisclosure(true)
    placeSummary(summary, details)

    fireEvent.click(summary)

    expect(details.open).toBe(false)
    expect(scrollBy).toHaveBeenCalledWith({ top: -400, behavior: 'instant' })
  })

  it('leaves a click that the rail stopped alone', () => {
    const { summary, details } = showDisclosure(true)
    placeSummary(summary, details)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    click.preventDefault()

    fireEvent(summary, click)

    expect(details.open).toBe(true)
    expect(scrollBy).not.toHaveBeenCalled()
  })
})
