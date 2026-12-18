/**
 * Tags that choose the browser projects of a test. The configuration removes
 * tagged tests from the projects that must not run them.
 *
 * - chromiumOnlyTag: the test needs a Chromium API, such as layout-shift entries.
 * - ownViewportTag: the test sets its own window widths, so it runs once for
 *   each engine, in the desktop project, and not again in the phone project.
 * - styledSelectTag: the test needs a select whose open list CSS can style
 *   (`appearance: base-select`). The engines in `enginesWithoutStyledSelect`
 *   leave it out; a gallery test fails when that list no longer matches what
 *   an engine supports.
 * - fullRunTag: the test runs in the full run only: a local run and the
 *   fresh build of the release workflow. The pull request check sets
 *   E2E_SCOPE=critical and leaves it out. Use it for a test that proves a
 *   test helper, and for a combination that repeats a case of the critical
 *   set with other values.
 */
export const chromiumOnlyTag = '@chromium-only'
export const ownViewportTag = '@own-viewport'
export const styledSelectTag = '@styled-select'
export const fullRunTag = '@full-run'
export const enginesWithoutStyledSelect: readonly string[] = ['firefox']
