# Verification and release

## Required quality checks

Run the same checks locally and in CI from a clean checkout. Record results for the reviewed revision. A failing check blocks sign-off.

1. **Lint.** Use [Next.js and TypeScript ESLint rules](https://nextjs.org/docs/app/api-reference/config/eslint) and [`eslint . --max-warnings 0`](https://eslint.org/docs/latest/use/command-line-interface#--max-warnings). Require zero errors and zero warnings across application, tests, scripts and configuration. Exclude generated output and dependencies.
2. **Types.** Require strict TypeScript and zero diagnostics. For supported Next.js versions run [`next typegen && tsc --noEmit`](https://nextjs.org/docs/app/api-reference/cli/next#next-typegen-options) with tests and route types included. Keep build type checks enabled. Fix causes without broad suppressions, blanket exclusions or relaxed rules.
3. **Tests.** Map each meaningful behavior and failure mode below to a check. Use unit tests for filter combinations, ordering, URL parsing, pagination, expiry and validation. Test component behavior for keyboard controls, localized labels, dialogs, loading and retry. Exercise real handlers with isolated storage for authorization, duplicate saves, failure recovery, cache headers and revocation. Include a regression test with each reproducible defect. Review coverage gaps in branches that matter.
4. **Production.** Build, start the production server and run Playwright in Chromium, Firefox and WebKit. Chromium runs each test. Firefox and WebKit run the interaction tests and the width sweep at a phone, a tablet and a desktop width. Record an engine that cannot run on the test machine as a skipped step. Cover the guest path below, filter and history restoration, account isolation and keyboard flows. Keep manual design comparison alongside browser tests.
5. **Duplication review.** Require zero avoidable duplication before sign-off. Check each specialist's changes and the integrated codebase for copied blocks and equivalent logic under different names. Compare desktop and phone paths, handlers, utilities, JSX, SCSS and test setup. Search by behavior, constants and repeated expressions. Consolidate each shared rule at its owner, remove obsolete copies and rerun the affected tests. Verify the same filter inputs produce identical IDs, order and totals on both layouts. Record the paths reviewed, findings, fixes and reasons for any necessary repetition. Lint and type checks alone cannot establish this.

### First Playwright smoke test

Proposed `tests/e2e/catalogue.spec.ts`. Use a fresh guest context, an English fixture, a configured base URL and a named game list whose items expose stable public game IDs. Adapt selectors to the actual accessible markup. Use [retrying assertions](https://playwright.dev/docs/test-assertions) and avoid fixed waits.

```ts
import { expect, test } from '@playwright/test'

test('a guest can load the next 20 games without losing the first 20', async ({ page }) => {
  await page.goto('/')
  const games = page.getByRole('list', { name: 'Games', exact: true })
  const tiles = games.getByRole('listitem')
  const ids = () => tiles.evaluateAll(items => items.map(item => item.getAttribute('data-game-id')))

  await expect(page.getByText('73 Results', { exact: true })).toBeVisible()
  await expect(tiles).toHaveCount(20)
  const first = await ids()

  await page.getByRole('button', { name: 'Load More', exact: true }).click()
  await expect(tiles).toHaveCount(40)
  await expect(tiles.nth(20)).toBeVisible()
  const expanded = await ids()
  expect(expanded.every(Boolean)).toBe(true)
  expect(expanded.slice(0, 20)).toEqual(first)
  expect(new Set(expanded).size).toBe(40)
  await expect(page.getByText('73 Results', { exact: true })).toBeVisible()
})
```

## Build and evidence

Run a clean, locked Yarn install, lint, type-check, unit and component tests, production build and headless browser tests. Document the scripts that exist, the exact revision, Node and package versions, test data, browser versions, results and any skipped steps. No production secrets in CI. Use isolated temporary databases and browsers. Disable or redact traces, request bodies and screenshots during credential entry.

| Check | Acceptance evidence |
| --- | --- |
| First view | Stable fixtures, English, no personal data, fonts ready, all relevant images decoded, first slide selected, reduced motion and a fixed device scale. The full page opens without an auth redirect, and nothing opens by itself. |
| Exact desktop | 1600 CSS px, full page. Use source at 1× and a full-height browser capture. Check order, borders, density, panel widths, baselines, spacing, weights, shadows, crops, colors, badges, inline artwork, footer and end of document. Never force the page to the reference height to hide drift. |
| Exact mobile | 402 × 874 CSS px. Overlay the header alone, including the progress strip. Inspect the remaining mobile experience separately. Confirm the drawer, focus return, scrolling and portrait-to-landscape transition. |
| Width sweep | Exercise 280, 320, 360, 375, 390, 402, 412, 430, 480, 600, 768, 820, 1024, 1180, 1280, 1366, 1440, 1536, 1600, 1920, 2560, 3440 and 3840 CSS px. These are test points, not breakpoints. The minimum supported width is 280 px. Sweep each real breakpoint at minus one, exactly and plus one, and resize continuously between the test points. Check no unintended document overflow, clipping, overlap, inaccessible control or accidental truncation, and no blanket overflow rule that hides a fault. `tests/e2e/width-sweep.spec.ts` automates this with one page load for each target. Chromium checks the 23 widths and each breakpoint; for a container breakpoint it finds the window widths where the container crosses the value. Firefox and WebKit check 402, 768 and 1600 px. Only a part marked `data-scroller` may hold content outside the window. |
| Browsers and devices | Automated runs use Chromium, Firefox and WebKit. Where a device is available, check Safari on a real iPhone and Chrome on a real Android phone. Label each result as emulated or physical. Cover portrait and landscape, browser resize, zoom, a high-density screen, touch, mouse and keyboard, the safe areas of a phone, and a resize while a menu, the filter sheet or a dialog is open. `E2E_ENGINES` selects the engines, and the default is all three. A developer computer leaves out an engine that does not start, and the pull request check runs all three. The zoom check uses a window of the width divided by the zoom factor: the heading grows on screen at each step from 100% to 400% at 1920 and 2560 px and reaches at least 200%. |
| Visual review | Store reference, current, overlay and diff images privately per revision. Inspect every significant region. Record one real mismatch with cause, before/after and a regression check when encountered. No blind snapshot refreshes. Separate reference fidelity from future regression baselines. A width without a reference gets a reviewed design target first, then a regression baseline at a small set of widths. Include the loading, empty, error and disabled states. |
| Accessibility | Keyboard-only full traversal, Escape, return focus, labels, accessible names, current and selected states, live result count, high zoom, motion preference, touch targets, automated checks and manual review. Include long English and Finnish text. Check the semantic structure in the accessibility tree of each section: landmarks, one level-one heading, heading levels in order, lists, native controls, names and states. A manual pass with a screen reader covers the guest path, the filters, each dialog and the account path. A failure blocks sign-off. The automated check runs axe with the WCAG 2.2 A and AA rules and the best-practice rules on each page. Text on a gradient or an image is measured on its background pixels. A reference colour below the contrast target is listed with its foreground and measured ratio, and each other contrast failure fails the check. |
| Catalogue | Unit-test stable ordering, multi-supplier union plus category intersection, empty/reset, deduplication, 20 → 40 → 60 → 73 and exhaustion. Test keyboard and touch for both carousels, rails, menu, sort, filter sheet, details, language and footer. |
| Identity | Registration, wrong credentials, rate limiting, sign-in, save, repeated save, removal, persistence on reload, 401 without session, invalid IDs, malformed or expired session, logout, revoked session, CSRF rejection and failure recovery. Two tabs share the login and react to logout. Two separate browser contexts never see each other's data. Verify cookie attributes and no authentication values in Web Storage or client-visible data. From the details as a guest: save through login and save through registration, each with one stored record. A change between the two forms and a corrected error keep the waiting save. Cancel and Escape discard it and return focus to the same game. A later sign-in that did not start from Save stores nothing. A failed save after a good sign-in keeps the session and offers Retry. A double click stores one record. Run the flow with the keyboard and in the phone project. With accounts off, the page shows no save control and no sign-in action. |
| Design system | Show the same component in two production sections, run its interaction tests and demonstrate a reversible token change in the local gallery. Restore defaults and compare both reference widths. Verify the gallery stays out of the production page bundle. |
| Loading | Compare cold and repeat visits at desktop and phone widths with throttling. Inspect initial HTML, the request waterfall, LCP resource, image sizes, layout shifts and duplicate requests. Delay or fail private calls and verify the catalogue remains usable. |
| Cache isolation | Compare a hashed asset, public HTML and private success and error responses at the app and any available proxy. Verify private responses have `private, no-store`. Test saving, removing, logout in another tab, switching users in the same browser, Back/Forward and an old response arriving after logout. No stale private content may appear. Verify a fixture change appears after rebuilding. |
| Rendering | Inspect production route output and initial HTML with JavaScript disabled. Identify what was rendered at build time, what was produced per request and what hydrated. Compare two users' network responses. Inspect actual cache headers at the app and proxy. |
| Performance | Measure mobile and desktop on a production build. Record conditions and median of repeat runs for LCP, CLS, transfer size and JS, plus an interaction trace for filtering. The target for CLS is 0 at each tested width. Investigate layout shifts, hydration warnings and waterfalls. Distinguish lab traces from field data. The browser tests measure layout shift in Chromium from load to idle at 402 and 1600 px, and the target is 0. With the root font size at 200% the page has no horizontal overflow at 402 and 1600 px. |
| Review | Use an independent read-only review on a stable revision. Compare the whole baseline-to-final diff, untracked files and dependencies alongside small incremental tests. Record a concrete issue or tradeoff and the reason for the final choice. Rerun the affected tests and compare the integrated output. |

Prefer prerendered public catalogue markup if it fits the chosen route. Static fixtures change on rebuild. Request-time account data belongs in private, uncached handlers or deliberately dynamic server-rendered UI. If the route reads cookies or query parameters on the server, verify the resulting rendering mode and document it honestly. Server Components can participate in either timing model. Avoid shipping JS for every tile just to display a picture. See [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components) and [self-hosting](https://nextjs.org/docs/app/guides/self-hosting).

## Delivery checklist

1. **Prepare locally.** Keep this repository private. Use a multi-stage build and a single non-root Next.js runtime, independent Compose project, private persistent data volume, minimal health endpoint and a Docker allowlist that excludes credentials, development data, raw design references and local handoff notes. Smoke-test a fresh container, restart it and confirm data persistence and migrations.
2. **Before publishing.** Confirm the intended private remote and reviewer access, hostname, permission to show supplied art and marks, and whether an access-limited preview is appropriate. No actual games, payments or collection of genuine credentials. Keep the public demo clearly identifiable as a technical exercise. Do not present mock legal text as an actual licence. Prefer an unindexed review preview. A noindex directive is not access control.
3. **Check the hosting environment.** Proposed hostname is `igames.livingthreadstudios.com`. Verify current DNS, wildcard conflicts, ingress, capacity, backups, security updates, TLS provider, free disk and memory before rollout. Capture health checks for the existing portfolio and studio as controls. Never reuse their deploy identity, secrets, volumes or route names.
4. **Prepare independent delivery.** Use CI with protected release approval, revision-pinned image, isolated deploy identity, host-specific Traefik route and automated TLS if the existing stack is confirmed. No new public database or app port. Keep auth secrets in the runtime secret store. Disable deployment by default. Check forwarded headers, cookie scope, private response caching and health routing. Keep a last-known-good image and database backup.
5. **On an explicitly approved release.** Publish only the approved revision. Route only the agreed subdomain. Verify DNS, HTTP to HTTPS, certificate host and expiry, revision, health, root, assets, mobile header, login/save/logout and cache behavior. Check sibling sites still work. Never change root or wildcard DNS as a shortcut.
6. **Rollback.** On a failed smoke test, restore the previous healthy app and compatible data using the rehearsed plan. On first release withdraw only the new route if no prior image exists. Preserve evidence and backups. Verify all sites again. Report exact status and limits.

The final README needs concise setup, run commands, architecture decisions, expected account workflow, screenshots where sharing is permitted, test commands, known limitations and the actual live URL only once verified. Keep personal notes and correspondence separate.
