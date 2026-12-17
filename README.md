# Games catalogue

A responsive Games page with a mobile header and an account demo in one Next.js application. The first view is the complete catalogue. Visitors can explore it without an account.

**Status on 17 December 2026** — Application scaffold. The page shell shows the background and the Casino Games heading, and the checks below pass. The page sections, the account demo and a production endpoint are not built yet. No credentials are included.

## Start here

1. [Delivery plan](docs/master-plan.md) sets the scope, work order and acceptance criteria.
2. [Design inventory](docs/design-reference.md) records measured frames, content and expected interactions.
3. [Authentication and storage](docs/auth.md) explains the protected action and session lifecycle.
4. [Verification and release](docs/verification.md) covers reference comparisons, tests, deployment and rollback.
5. [Decisions](docs/decisions.md) records scope changes and design choices. [CLAUDE.md](CLAUDE.md) defines project conventions.

As implementation lands, replace this status with reproducible setup and run instructions, tested versions, a safe demo walkthrough, known limitations and the actual check results. Keep credentials, raw reference files and local coordination notes out of the repository.

## Run locally

### Requirements

- Node.js 22.18 or later (tested with 22.23.2). Jest loads `jest.config.ts` with Node's native TypeScript support, which is on by default from 22.18.
- Yarn classic 1.22.22. Do not use npm.
- Network access to Google Fonts during `yarn build` and `yarn dev`. The font module downloads the font files once and serves them from the build.

### Install

```bash
yarn install --frozen-lockfile
yarn playwright install chromium firefox webkit
```

The second command downloads the browsers for the browser tests into the user cache. It installs no system packages. WebKit also needs system libraries; where they are absent, leave WebKit out of `E2E_ENGINES`. The pull request check runs all three engines.

### Scripts

| Script | What it does |
| --- | --- |
| `yarn dev` | Development server on http://localhost:3210. For another port: `yarn next dev --port <n>` |
| `yarn build` | Production build |
| `yarn start` | Production server (`--port` sets the port) |
| `yarn clean` | Removes build, test and coverage output |
| `yarn code:lint` | ESLint with zero warnings allowed |
| `yarn code:prettier` | Formats the code |
| `yarn code:prettier-check` | Checks the format without changes |
| `yarn type-check` | Generates route types, then `tsc --noEmit` |
| `yarn test` | Unit and component tests (Jest, Testing Library) |
| `yarn test:e2e` | Builds, starts the production server on port 3211 (or `E2E_PORT`) and runs Playwright in each engine of `E2E_ENGINES`, at 1600 × 900 (`<engine>-desktop`) and 402 × 874 (`<engine>-phone`) |
| `yarn verify` | Type check, lint, format check, unit tests and build in sequence |

### Structure

| Path | Content |
| --- | --- |
| `src/app/` | Routes only: `layout.tsx`, `page.tsx`, `not-found.tsx`, `api/health/route.ts` |
| `src/config/` | Shared constants, such as the id of the main landmark |
| `src/features/<feature>/` | Feature components, hooks, helpers and their tests |
| `src/sass/` | Design tokens, reset, fluid functions, breakpoint, layout and focus mixins, global styles |
| `src/fonts/` | Font declarations, one CSS variable per family |
| `tests/e2e/` | Playwright tests |
| `tests/helpers/` | Shared browser test helpers: widths, width sweep, accessibility, layout shift, text size |
| `tests/setup/` | Jest setup |

Unit and component tests sit beside the code in `__tests__/` folders. Jest uses jsdom by default; a test of server code, such as a route handler, starts with the `/** @jest-environment node */` docblock. The `@/` import alias points to `src/`. SCSS Modules load shared partials with `@use 'sass/<name>'`. Folders are added only when they have real content.

## Responsive rules

- **Fluid sizes.** `src/sass/_fluid.scss` has `fluid-length` (px) and `fluid-type` (rem, so the font size setting applies). Each passes exactly through its value at 402 px and at 1600 px and is constant outside. `fluid-type` stops the build when browser zoom would not enlarge the text.
- **Breakpoints.** `src/sass/_breakpoints.scss` holds the only list, with `media-up`, `media-down`, `container-up` and `container-down`. `src/config/breakpoints.ts` is the same list for the tests; a unit test fails when they differ. A value marked provisional is confirmed by the task that owns the component.
- **Page grid.** `main` is a grid with the lines `window-start`, `content-start`, `content-end` and `window-end` (`src/sass/_layout.scss`). Each child of `main` is a column section and a `content` query container. A rail that continues to the window edge uses `column-to-window-end`; a band from edge to edge uses `window-wide`. Do not use `100vw` for a width: it includes the scrollbar.
- **Query containers.** A container is one section, not the whole column. In current Chromium and Firefox, `container-type: inline-size` adds no layout containment. Older engines of the support list can add it, and then a fixed or absolute descendant takes the section as its containing block. So an overlay uses the top layer (a modal `dialog` or a popover), and a part that leaves the column belongs to a section placed with `column-to-window-end` or `window-wide`.
- **Scrollers.** A part that is designed to scroll sideways has the attribute `data-scroller` (`src/config/scrollers.ts`) and `overflow-x: auto`. The width sweep accepts content outside the window only inside such a part. Never hide a fault with `overflow: hidden`.

## Browser tests

- `E2E_ENGINES` selects the engines: a comma list of `chromium`, `firefox` and `webkit`. The default is all three. One engine: `E2E_ENGINES=firefox yarn test:e2e`. One project: `yarn test:e2e --project chromium-phone`.
- Chromium runs each test. Firefox and WebKit leave out the tests tagged `@chromium-only` (layout shift and zoom). A test tagged `@own-viewport` sets its own widths and runs only in the desktop project of each engine.
- The width sweep checks the 23 test widths of [verification](docs/verification.md) and each breakpoint one pixel below, at and above, in Chromium, and 402, 768 and 1600 px in Firefox and WebKit. To add a section, add one line to `widthSweepTargets` in `tests/helpers/sweep-targets.ts`. `E2E_SWEEP_SCREENSHOTS=<folder>` writes one screenshot per width there.
- To check a section's accessibility, call `findAccessibilityViolations(page, { include: '<selector>' })` from `tests/helpers/accessibility.ts` and assert its tree with `toMatchAriaSnapshot`. Text on a gradient or an image is measured on its background pixels: the whole box of the element, with the text hidden. An image or an icon of the text colour in that box gives a false failure; then measure a narrower element that holds only the text. A reference colour below the contrast target goes into `knownContrastExceptions` with its foreground and measured ratio; any other contrast failure fails the check.
- `measureLayoutShift(page, path)` returns the layout shift from load to idle (Chromium); the target is 0. `setRootFontSize(page, '200%')` simulates a larger default font size.
- `tests/e2e/harness.spec.ts` proves that each check fails when its fault is present.
