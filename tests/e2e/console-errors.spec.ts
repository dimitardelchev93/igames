import { expect, test } from '@playwright/test'

import { findUnexpectedConsoleErrors, type ConsoleEntry } from '../helpers/console-errors'
import { chromiumOnlyTag, fullRunTag, ownViewportTag } from '../helpers/tags'

const notFound = { path: '/missing-page', status: 404 }
const ownStatus = 'Failed to load resource: the server responded with a status of 404 (Not Found)'

function error(text: string, locationUrl = ''): ConsoleEntry {
  return { type: 'error', text, locationUrl }
}

/**
 * The rule for console errors in the page tests, with the locations that
 * each engine gives. It needs no page, so it runs once.
 */
test.describe('Console error rule', { tag: [chromiumOnlyTag, ownViewportTag, fullRunTag] }, () => {
  test('accepts the own status message of an error route with or without a location', () => {
    expect(
      findUnexpectedConsoleErrors(
        [error(ownStatus, 'http://127.0.0.1:3211/missing-page')],
        notFound,
      ),
    ).toEqual([])
    expect(findUnexpectedConsoleErrors([error(ownStatus)], notFound)).toEqual([])
  })

  test('accepts at most one own status message', () => {
    expect(findUnexpectedConsoleErrors([error(ownStatus), error(ownStatus)], notFound)).toEqual([
      ownStatus,
    ])
  })

  test('reports a status message from another address, another status or a 200 route', () => {
    expect(
      findUnexpectedConsoleErrors([error(ownStatus, 'http://127.0.0.1:3211/other')], notFound),
    ).toEqual([ownStatus])
    expect(findUnexpectedConsoleErrors([error(ownStatus)], { ...notFound, status: 410 })).toEqual([
      ownStatus,
    ])
    expect(findUnexpectedConsoleErrors([error(ownStatus)], { path: '/', status: 200 })).toEqual([
      ownStatus,
    ])
  })

  test('reports each other error and ignores other message types', () => {
    expect(
      findUnexpectedConsoleErrors(
        [
          error(ownStatus),
          error('Uncaught TypeError: x is undefined'),
          { type: 'warning', text: 'A warning', locationUrl: '' },
        ],
        notFound,
      ),
    ).toEqual(['Uncaught TypeError: x is undefined'])
  })
})
