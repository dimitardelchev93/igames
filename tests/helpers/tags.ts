/**
 * Tags that choose the browser projects of a test. The configuration removes
 * tagged tests from the projects that must not run them.
 *
 * - chromiumOnlyTag: the test needs a Chromium API, such as layout-shift entries.
 * - ownViewportTag: the test sets its own window widths, so it runs once for
 *   each engine, in the desktop project, and not again in the phone project.
 */
export const chromiumOnlyTag = '@chromium-only'
export const ownViewportTag = '@own-viewport'
