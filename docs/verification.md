# Verification and release

This guide says which checks exist, where they run and what they proved. A row marked **automated** runs in the workflows on each package that can reach production. A row marked **ran** was run by hand on the date given. A row marked **planned** has not run; it is not a result.

The repository is public since 18 December 2026: each tracked file, commit message, pull request text and workflow log is public.

## Commands

| Command | What it runs |
| --- | --- |
| `yarn verify:quality` | Type check (`next typegen && tsc --noEmit`), ESLint with zero warnings, the Prettier check, the document links and the unit tests, with no build |
| `yarn verify` | `yarn verify:quality`, then the production build |
| `yarn type-check`, `yarn code:lint`, `yarn code:prettier-check` | One part of `yarn verify:quality`; `yarn code:prettier` formats the code |
| `yarn clean` | Removes build, test and coverage output |
| `yarn test <path>` | Unit and component tests (Jest, Testing Library) |
| `yarn test:e2e` | Builds and starts the production server on port 3211 (or `E2E_PORT`) and the gallery build on the next port, then runs Playwright in each engine of `E2E_ENGINES` |
| `E2E_SCOPE=critical yarn test:e2e` | The critical set only |
| `E2E_ENGINES=firefox yarn test:e2e` | One engine; the default is `chromium,firefox,webkit` |
| `yarn test:e2e --project chromium-phone` | One project: `<engine>-desktop` (1600 × 900), `<engine>-phone` (402 × 874) or `<engine>-gallery` |
| `yarn docs:check` | The Prettier check of `README.md` and `docs/`, then `yarn docs:links` (local links and anchors) |
| `gh workflow run verify.yml --ref <branch> -f scope=full` | The full set in the three engines on GitHub |
| `python3 -B infra/test_select_release.py` | The tests of the release decision; the other `infra/test_*.py` files test the other release scripts |

Each command was run on the revision of this guide. Node.js 22.18 or later and Yarn 1.22.22 are required; `yarn playwright install chromium firefox webkit` downloads the browsers. WebKit needs system libraries; a computer without them leaves WebKit out of `E2E_ENGINES`.

## Continuous integration

| Workflow | Trigger | What it runs |
| --- | --- | --- |
| `verify.yml`, pull request with code | Each pull request | Quality checks, one build of the release package, the container test, one gallery build, and the critical set of the browser tests in Chromium, in 8 parts. Each test runs against that one package. The job "Pull request check" gives the one result |
| `verify.yml`, pull request with documents only | Each changed path is `README.md` or a Markdown file under `docs/` | The documents job only: the diff, the format, the local links and the anchors. A renamed file counts with its old and its new path. A change of any other file, `CLAUDE.md` and `infra/README.md` included, runs the checks of a pull request with code |
| `verify.yml`, on demand | `gh workflow run … -f scope=full` | The full set in Chromium (4 parts), Firefox (7 parts) and WebKit (8 parts) |
| `deploy.yml`, push to `main` | A merge whose pull request check tested the same tree | No build and no test: the package that the check tested is deployed under the revision of `main` ([release path](../infra/README.md#release-path)) |
| `deploy.yml`, push to `main` | Each other case | A fresh build of the exact revision, each check and the full set in the three engines, then the deployment |

- **One package for each run.** The checks build the release package one time. The container test and each browser job fetch it by its artifact ID, check its SHA-256 and test those bytes. No job restores a cache: each installs the locked packages, about 35 seconds, so nothing of an earlier run can reach the package.
- **Parts.** Part _k_ of _n_ takes each _n_-th test of the list (`infra/take_part.py`), so the slow test files spread over the parts. `infra/release_candidate.py` holds the engines, the parts and the required job names, and `infra/test_release_candidate.py` compares them with the workflow files. A Chromium job runs two tests at a time; Firefox and WebKit run one.
- **Why Chromium only on a pull request.** A check with the three engines took 5 min 2 s and 60 billed minutes, and jobs waited for a free runner. Cost: a merge that releases the tested package goes live with no Firefox or WebKit run on its tree; a fault there shows on the next full set.

Measured on 18 December 2026 (automated):

| Run | Jobs | Time | Result |
| --- | --- | --- | --- |
| Pull request check, code | 14, and 1 skipped | 3 min 24 s from start to end | Passed |
| Release, tested package promoted | 3, and 1 skipped | 44 s from start to end | Passed; the workflow verified the live revision |
| Release, fresh build with the full set | 26 | 6 min 15 s | Passed; Firefox 701 tests and WebKit 702 tests |

## Browser tests

- **Engines and tags.** Chromium runs each test. Firefox and WebKit leave out the tests tagged `@chromium-only` (layout shift and zoom). Engines in `enginesWithoutStyledSelect` (`tests/helpers/tags.ts`, today Firefox) leave out `@styled-select`; a gallery test fails when that list no longer matches what an engine supports. A test tagged `@own-viewport` sets its own widths and runs only in the desktop project of each engine.
- **Critical and full set.** `critical` leaves out the tests tagged `@full-run` and the routes with `repeatsTemplate` in `tests/helpers/routes.ts`. Tag a test `@full-run` when it proves a helper on a fixture or repeats a critical case with other values. A unit test (`src/config/__tests__/routes.test.ts`) holds the list of the critical routes, so each new route is a decision.
- **Routes.** `allSiteRoutes` in `tests/helpers/routes.ts` lists each route with its path, status, level-one heading, sweep root, landmarks and required containers. The width sweep, the window shapes, the accessibility test and the shell test cover each row, so a new route is one row. A test that opens the catalogue uses `gamesPagePath`, never a literal path. The shell test checks the words of the server HTML that the release checks read.
- **Packaged runs.** `E2E_SITE_BUNDLE=<folder>` starts `node server.js` in an unpacked release package, and `E2E_GALLERY_PREBUILT=1` starts the gallery build in `.next-gallery`. The workflows set both.
- **Helpers** (`tests/helpers/`): `findAccessibilityViolations` and the contrast check (`accessibility.ts`), `waitForHydration` (`hydration.ts`), `measureLayoutShift`, `emulateSlowConnection` and `setRootFontSize`, `representativeSizes`, `readStateAcrossResize` (`resize-state.ts`), the filter presentations (`filter-presentation.ts`), `measureGrid` (`grid.ts`), `checkWithEachScrollbar` (`scrollbars.ts`), the window shapes (`window-shapes.ts`) and `expectedLayouts` (`expected-layouts.ts`). Each helper is proven on a fixture, and `tests/e2e/harness.spec.ts` proves that each check fails when its fault is present.
- **Scrollbars.** Playwright starts Chromium with overlay scrollbars; `checkWithEachScrollbar` starts a second Chromium with a classic 15 px scrollbar. Firefox in Playwright gives a scrollbar no width with each preference tried, so it checks only the overlay case and the test notes this.

## Checks

| Check | Status | What it proves |
| --- | --- | --- |
| Lint | automated | `eslint . --max-warnings 0` with the Next.js, TypeScript, accessibility, Jest, Testing Library and Playwright rules, on the application, tests, scripts and configuration |
| Types | automated | Strict TypeScript, zero diagnostics, route types included |
| Unit and component tests | automated | Filter combinations, ordering, address parsing, pagination, expiry, validation, keyboard controls, localized labels, dialogs, loading and retry, and the account handlers with isolated storage: authorization, duplicate saves, failure recovery, cache headers and revocation |
| Style guards | automated | No literal font, spacing, radius, line or shadow value and no colour outside the palette in the stylesheet of a part |
| Page layout | automated | `tests/e2e/gallery/page-layout.spec.ts` checks each region and catalogue slot against its reference box at 1600 CSS px within 0.5 px, and at each test width the order of the regions, no layout fault and that the page ends at the footer. `tests/e2e/decoration-guard.spec.ts` proves that the layout check still fails on a fault beside a decoration |
| Width sweep | automated | `tests/e2e/width-sweep.spec.ts` loads each route once and checks 280, 320, 360, 375, 390, 402, 412, 430, 480, 600, 768, 820, 1024, 1180, 1280, 1366, 1440, 1536, 1600, 1920, 2560, 3440 and 3840 CSS px. These are test points, not breakpoints; the minimum supported width is 280 px. It checks each media breakpoint one pixel below, at and above, and each container crossing one pixel below, at and above, in both resize directions; a container crossing is found on the content box of the container, also where a container gets narrower while the window grows. It finds no document overflow, clipping, overlap or hidden control; only a part marked `data-scroller` may hold content outside the window. A component that is built and missing from a route is a failure. Chromium runs it on each pull request; Firefox and WebKit run it in the full set |
| Grid columns | automated | Two columns at 280, 402 and 480 px, three at 550 px, four at 600, 768 and 820 px, five without the sidebar at 1024 px, and five with the sidebar at 1180 and 1600 px, true with each scrollbar type. The count never goes down while the window grows. Near 600 px the grid is checked with a classic and an overlay scrollbar |
| Window shapes | automated | A short window, a phone on its side, the 320 × 256 reflow size and text at 200% (`window-shapes.ts`) |
| Footer | automated | `tests/e2e/footer.spec.ts`: four columns of 395, 247, 247 and 247 px with 48 px gaps at 1600 px; two by two in reading order at 1158, 768 and 500 px; one column at 499, 402 and 280 px; no footer label on two lines from 500 px |
| Language | automated | `tests/e2e/language.spec.ts` and the proxy unit tests: `/` answers 200 in English with no cookie, `/fi` in Finnish; `/en` paths redirect with 308; unknown paths answer 404 with the frame and the localized heading, also without JavaScript; the switch keeps the query string, the hash, the scroll position and the focus, and leaves Web Storage empty |
| Catalogue | automated | Stable ordering, supplier union within a category, empty and reset, Load More at 20, 40, 60 and 73 with no duplicate, history, reload and no-script deep links, and the reference details at 1600 px |
| Identity | automated | `tests/e2e/accounts/` on a second server with accounts on: registration, wrong credentials, rate limits, save through sign-in and through registration with one stored record, a double click, a failed save with Retry, persistence on reload, sign-out in another tab, two browser contexts that never share data, cookie attributes and empty Web Storage. `tests/e2e/accounts-off.spec.ts` checks the page with accounts off |
| Component gallery | automated | The `<engine>-gallery` projects: the automated rules for each section, layout faults at 280, 402, 768, 1280 and 1600 px and at 200% text, the interaction tests of each primitive, each text style in its loaded face, each token and each icon file. After a build, `.next` holds no gallery marker |
| Accessibility | automated | See [Accessibility](#accessibility) |
| Layout stability | automated | See [Performance and loading](#performance-and-loading) |
| Live release | automated | After each deployment the workflow checks the public page, the revision header `X-Igames-Revision`, `/api/health` and the HTTP redirect |
| Cache headers on the live site | ran, 18 December 2026 | Each request type of [loading and caching](architecture.md#loading-and-caching) answered with the header in that table |
| Manual screen reader pass | planned | The guest path, the filters, each dialog and the account path with a screen reader |
| Real devices | planned | Safari on an iPhone and Chrome on an Android phone, portrait and landscape, touch and the safe areas. Today each phone result is emulated |
| Visual review against the reference | planned as a recorded check | The sections were compared with the reference at 1600 and 402 px while they were built. No stored set of reference, current, overlay and diff images exists in the repository |
| Lab performance traces | planned | The median of repeated LCP, CLS, transfer size and JavaScript measurements on phone and desktop, and an interaction trace for filtering |

## Accessibility

- **Automated.** axe with the WCAG 2.2 A and AA rules and the best-practice rules on each route and each gallery section (`findAccessibilityViolations`), and an accessibility tree snapshot of each section (`toMatchAriaSnapshot`): landmarks, one level-one heading, heading levels in order, lists, native controls, names and states.
- **Contrast on pixels.** Text on a gradient or an image is measured on the pixels behind its line boxes, with the text hidden, and the lowest ratio counts. An element with no text box, such as a form field, is measured on its whole box. A reference colour below the target is listed in `knownContrastExceptions` with its foreground and measured ratio; each other contrast failure fails the check. Four parts that are not text stay below 3:1 as drawn and are listed too: the chip border (2.93), the field border (2.13), the progress fill on its track (2.64) and the tick of the current language row (2.64).
- **Keyboard and focus.** Browser tests cover the full keyboard path of each dialog, the menu, the filter form in its three presentations, the rails, Load More and the account forms: focus moves in, stays in, returns on close and moves to the same control when a resize changes the presentation.
- **Zoom and text size.** The heading grows on screen at each zoom step from 100% to 400% at 1920 and 2560 px. With the root font size at 200% the page has no horizontal overflow at 402 and 1600 px.
- **Planned.** One manual pass with a screen reader before the final sign-off.

## Performance and loading

- **Layout shift (automated, Chromium).** The layout stability test measures each page type from load to idle at 402 and 1600 px with no limit and on a slow connection (150 ms latency, 200 kB/s, a processor four times slower). The target is 0. It also checks that each web font face has `font-display: optional`, that the server HTML of each page type preloads each font file, that each font file is cached as immutable and that the footer starts at or below the window height. Held-HTML cases end the server HTML at a fixed place, with the scripts blocked, and check that each part on screen keeps its box when the rest arrives (`readBoxAtCutAndAtEnd`), and a reservation guard fails when a measured text width no longer equals the box that it reserves, in English and in Finnish.
- **Rendering (automated).** The build route table shows each page as prerendered and the state route as rendered per request. The shell test reads the server HTML of each route. A search of the client files of the build finds no dictionary or content text of the other language and no server module text.
- **Cache isolation (automated).** The account handler tests check `private, no-store` on each answer and each refusal. The account provider tests check that an answer of an earlier session changes nothing.

## Release and rollback

- [Release path](../infra/README.md#release-path): the package, the promote and build paths, and the deployment with an automatic return to the earlier image on a failed update.
- [Switch accounts off, roll back, recover](../infra/README.md#switch-accounts-off-roll-back-recover): the steps for accounts, an image rollback and a `compose.yaml` rollback.
- Production is https://igames.livingthreadstudios.com/. Each push to `main` is a production release. The site sends a noindex header but has no access limit, so each merged change is public.
- A recovery after a later fault is a reviewed revert through `main`. The server keeps the earlier healthy image for an administrator recovery.
