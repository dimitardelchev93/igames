# Games catalogue

A responsive Games page with a mobile header and an account demo in one Next.js application. The first view is the complete catalogue. Visitors can explore it without an account.

**Status on 18 December 2026** — The Games page is built and live at https://igames.livingthreadstudios.com/casino, in English and in Finnish (`/fi/casino`): the header with the phone menu, the category strip, the promotions, the catalogue with filters, sort and Load More, the article, the providers and the footer. The account demo is built. Accounts are off on the live site, so a visitor sees the guest preview there; [Authentication and storage](docs/auth.md) tells how to run it with accounts on. No credentials are included.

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

### Install

```bash
yarn install --frozen-lockfile
yarn playwright install chromium firefox webkit
```

The second command downloads the browsers for the browser tests into the user cache. It installs no system packages. WebKit also needs system libraries; where they are absent, leave WebKit out of `E2E_ENGINES`. The pull request check runs Chromium, and the full set on GitHub runs all three engines.

### Scripts

| Script | What it does |
| --- | --- |
| `yarn dev` | Development server on http://localhost:3210. For another port: `yarn next dev --port <n>` |
| `yarn gallery` | Component gallery on http://localhost:3213/gallery, a development server of its own build. For another port: `yarn gallery --port <n>` |
| `yarn build` | Production build |
| `yarn start` | Production server (`--port` sets the port) |
| `yarn clean` | Removes build, test and coverage output |
| `yarn code:lint` | ESLint with zero warnings allowed |
| `yarn code:prettier` | Formats the code |
| `yarn code:prettier-check` | Checks the format without changes |
| `yarn type-check` | Generates route types, then `tsc --noEmit` |
| `yarn test` | Unit and component tests (Jest, Testing Library) |
| `yarn test:e2e` | Builds and starts the production server on port 3211 (or `E2E_PORT`), then the gallery build on the next port, and runs Playwright in each engine of `E2E_ENGINES`: the page at 1600 × 900 (`<engine>-desktop`) and 402 × 874 (`<engine>-phone`), and `tests/e2e/gallery/` at 1600 × 900 (`<engine>-gallery`) |
| `yarn docs:links` | Checks the local links and anchors of `README.md` and of the Markdown files under `docs/` |
| `yarn docs:check` | Format check of those documents, then `yarn docs:links` |
| `yarn verify:quality` | Type check, lint, format check, document links and unit tests in sequence, with no build |
| `yarn verify` | `yarn verify:quality`, then the build |
| `yarn -s account:hash-password` | Asks two times for the password of the seeded demo account, with no echo, and prints only its hash. It also reads a password sent on standard input. See [authentication](docs/auth.md#run-with-accounts-on) |

### Structure

| Path | Content |
| --- | --- |
| `src/app/` | Routes only. `[lang]/` holds the root layout and each page in each language: `[lang]/layout.tsx`, `[lang]/page.tsx` (the home page), `[lang]/casino/page.tsx` (the Games page in its default state), `[lang]/casino/state/page.tsx` (the Games page for an address with catalogue parameters, which the proxy serves), `[lang]/[page]/page.tsx` (the simple pages). `global-not-found.tsx` (the 404 page), `gallery/layout.tsx` (the root layout of the gallery), `api/health/route.ts`, and the account routes in `api/account/` |
| `src/components/layout/` | The page frame, the page heading and the simple page |
| `src/config/` | Shared constants, such as the id of the main landmark |
| `src/components/ui/` | The shared UI primitives, each with its SCSS Module and tests |
| `src/gallery/` | The component gallery: one entry file per component in `entries/` |
| `src/assets/icons/` | Icon files that the components and the gallery import |
| `src/features/<feature>/` | Feature components, hooks, helpers and their tests |
| `src/features/providers/` | The providers panel of the Games page, its provider tiles and the 18 original logos |
| `src/features/promotions/` | The promotion rail at the top of the Games page: the text and picture panels and the catalogue address of each arrow. The panel art is in `src/content/assets/promotions/` |
| `src/features/article/` | The article below the catalogue: the painted separator, the cards of the four positions and their Read More disclosure |
| `src/lib/server/` | Server-only code of the accounts: settings, password hash, sessions, database, limits and the endpoints that the routes call. Each module starts with `import 'server-only'` |
| `src/instrumentation.ts` | Starts the accounts one time when the server starts; with accounts off it does nothing |
| `scripts/` | Command-line scripts, such as the document check and the password hash |
| `src/i18n/` | Languages, the language of an address, the language cookie, and the dictionary of interface text for each language |
| `src/content/` | The data access layer of the mock CMS, read on the server: an entry for each section, the catalogue entries (games, suppliers, categories, tile pictures) and the picture files |
| `src/sass/` | Design tokens, the colour palette, named text styles, reset, fluid functions, breakpoint, layout and focus mixins, global styles |
| `src/fonts/` | The web font files in their preload order, and the preload links of each root layout. The font faces and one CSS variable per family are in `src/sass/_fonts.scss` |
| `public/fonts/` | The latin web font files, each named after its content hash, and the licence of each family |
| `tests/e2e/` | Playwright tests |
| `tests/helpers/` | Shared browser test helpers: widths, width sweep, accessibility, layout shift, text size, gallery |
| `tests/setup/` | Jest setup |

Unit and component tests sit beside the code in `__tests__/` folders. Jest uses jsdom by default; a test of server code, such as a route handler, starts with the `/** @jest-environment node */` docblock. The `@/` import alias points to `src/`. SCSS Modules load shared partials with `@use 'sass/<name>'`. Folders are added only when they have real content.

## Component gallery

The gallery shows each primitive of `src/components/ui/` with each variant and state, where it appears on the Games page, and the same component in containers of 280, 402, 768 and 1280 px. It is a route of this app, `src/app/gallery/page.gallery.tsx`. Only a build with `IGAMES_GALLERY=1` reads the `.gallery.tsx` extension, and that build writes to `.next-gallery/`, so the production build and its container have no gallery route and no gallery code. The page `/gallery/page-layout` shows the page frame with a placeholder of the reference height in each slot.

| Primitive | Uses on the page |
| --- | --- |
| `Button` | Deposit, Read More, Load More and dialog actions; a button or a link, with a pending state |
| `IconButton` | Header actions with a count, the category rail control, the phone menu button and dialog close buttons |
| `Badge` | Unread counts; nothing at 0, "99+" above 99 |
| `Avatar` | The account circle, with initials or a placeholder |
| `ProgressBar` | The XP bar of the level strip, desktop and phone |
| `NavLink` | Header navigation and the phone menu, with the current-page dot |
| `CarouselDots` | Promotion rail and article panel |
| `Rail` | The providers panel, the category strip, the promotion rail and the article panel: one row that scrolls inside itself, with an optional fade and, for a fine pointer, previous and next controls, which can show only on hover. An overflow fade shows at an end only while an item is beyond it, with no padding of its own; the providers panel uses it and has no controls. Optional mouse drag with momentum (a flick coasts on, a rail with dots or snapping glides to a slide target, and new input stops it), snapping at the item start, dots that mark the current slide and go to a slide, `keepCurrentClear`, which keeps the item that holds `aria-current` clear of the fade, and an autoplay of at most five seconds of motion each time the rail comes on the screen, which the providers panel uses. The motion functions are in `railMotion.ts` and the autoplay rules in `railAutoplay.ts`. After hydration the item of the current slide of a rail with dots has `data-current-slide` (`railAttributes.ts`); the server HTML has none |
| `Chip` | Category chips: a link with `aria-current` or a toggle with `aria-pressed` |
| `FilterChip` | An active filter above the results, with a separate remove button |
| `Checkbox` | Supplier filter rows |
| `Select` | Sort; where the browser supports `appearance: base-select` (Chromium, current WebKit) the open list is styled, Firefox keeps its native list |
| `TextField` | Log in and Create account, with a password toggle, a hint and an error state |
| `Notice` | A short status or alert message |
| `Dialog` | The account dialog, game details with "Sign in to save", the filter form (`screen-then-drawer`) and the phone menu; optional `actions`, `returnFocus` and `onEscape` (Escape goes back a view in place of a close); when a view removes the focused control, focus goes to the title |
| `Divider` | The lines above the licence text and the copyright line of the footer; an `hr` with a `standard` or `subtle` tone |

The first five sections draw the foundations: every text style with an English and a Finnish specimen, every spacing value and size, every colour, line width, radius and shadow, and every icon file. All colour values live in one palette, `src/sass/_colors.scss`; a part takes a named text style and a spacing, colour, radius, line or shadow name, and a unit test fails on a literal value in a part.

The "Account" section shows the composites of `src/features/account/` with fixed answers in place of the account API: each state of Log in and Create account (validation, wrong alias or password, submitting, the limit, a taken alias, registration closed), Account created, the favourites list and its empty, loading and failed states, the save control in each state, "Sign in to save", the header account actions and the gate.

The section "Footer and providers foundations" shows the footer and providers tokens, type styles and icons. The "Footer" section shows the footer composites of `src/features/footer/` in English and Finnish, which read their content through `src/content/` as a page does. The "Providers panel" section shows `src/features/providers/` in English and Finnish, and the "Footer" section also shows the footer backdrop and the image marks.

**Walkthrough, two minutes.**

1. Run `yarn gallery` and open http://localhost:3213/gallery. Use `localhost`: the development server refuses its scripts to `127.0.0.1`.
2. In "One token, every component", pick Cyan. Press Tab from the colour choice: Deposit and the Rewards button both show a cyan focus ring. Press "Restore default": the ring is brand pink again. Both controls read one token, `--focus-ring-color`.
3. In Dialog, press "Open game details". Focus is on "Save to favourites". Press Tab and Shift+Tab: focus stays in the dialog. Activate "Save to favourites": the same dialog shows the sign-in view, with focus in Alias, and a click outside does not close it. Press Escape: focus returns to the opener.
4. In Dialog, open "Filters" in a window below 600 px: the form fills the screen and "Show results" stays in view. Widen the window past 1100 px with the form open: the dialog closes and focus moves to the same control in the sidebar.
5. In "Reference check", compare each control with the 1600 px reference on its reference background.

**Add a component.** Write `src/gallery/entries/<Name>Entry.tsx` that exports a `GalleryEntry` (`src/gallery/galleryEntry.ts`): a title, a summary, where it appears, an `Examples` component with each variant and state, and optionally `FrameExamples` for the container frames, which gets the `frameWidth` of its frame (each frame renders its own copy, so a part with landmarks can name each copy apart). Then add one line to `galleryEntries` in `src/gallery/utils/galleryEntries.ts`. The gallery browser tests check the new section for automated accessibility rules and layout faults at each width.

## Responsive rules

- **Fluid sizes.** `src/sass/_fluid.scss` has `fluid-length` (px) and `fluid-type` (rem, so the font size setting applies). Each passes exactly through its value at 402 px and at 1600 px and is constant outside. `fluid-type` stops the build when browser zoom would not enlarge the text.
- **Breakpoints.** `src/sass/_breakpoints.scss` holds the only list, with `media-up`, `media-down`, `container-up` and `container-down`. To change a breakpoint, edit its entry there; nothing else holds the value. The tests read the compiled list with `readBreakpoints()` from `tests/helpers/breakpoints.ts`, which checks each entry and stops Jest and Playwright with the same message on a fault. The reader is test code, so nothing of the list reaches the browser bundle. A value marked provisional is confirmed by the task that owns the component.
- **Page grid.** `main` is a grid with the lines `window-start`, `content-start`, `content-end` and `window-end` (`src/sass/_layout.scss`). Each child of `main` is a column section and a `content` query container. A rail that continues to the window edge uses `column-to-window-end`; a band from edge to edge uses `window-wide`. Do not use `100vw` for a width: it includes the scrollbar.
- **Query containers.** A container is one section, not the whole column. In current Chromium and Firefox, `container-type: inline-size` adds no layout containment. Older engines of the support list can add it, and then a fixed or absolute descendant takes the section as its containing block. So an overlay uses the top layer (a modal `dialog` or a popover), and a part that leaves the column belongs to a section placed with `column-to-window-end` or `window-wide`.
- **Scrollers.** A part that is designed to scroll sideways has the attribute `data-scroller` (`src/config/layoutAttributes.ts`) and `overflow-x: auto`. The width sweep accepts content outside the window only inside such a part. Never hide a fault with `overflow: hidden`.

## Language, text and content

- **The address is the language.** English is at `/` and Finnish is the same path after `/fi`. The server renders each address in its language and sets `lang` on the root element; nothing in the browser stores the language. `src/i18n/languageAddress.ts` gives the language of a path, the path of a page in a language, and `addressInLanguage`, which keeps the whole query string and the hash. Never build a language path by hand.
- **Two kinds of text.** Interface text (headings, labels, messages that the code owns) is in the dictionary, `src/i18n/dictionaries/<language>.ts`, grouped by feature: `common`, `footer`, `header`, `catalogue`, `promotions`, `article`, `account`. Editorial text (intros, legal lines, lists and their order) is content, `src/content/entries/<section>.ts`. Product names, game names, supplier names and the brand stay the same in each language. Game, supplier and category names come from the catalogue entries, `src/content/entries/catalogue/`, through `getCatalogue(language)`; a category name has one value for each language.
- **A new string.** Interface text: add the key to `en.ts`, then to `fi.ts`; the type of the Finnish dictionary refuses a missing key. Content: add a field to the shared part when it is the same in each language, or to each language of the localized part.
- **Server only.** A Server Component calls `getDictionary(language)` and `await getSectionContent(section, language)` and passes a client component only the strings that it needs, as props. So the text of the other language is not in the browser bundle of a page. A unit test fails when a `'use client'` file imports a dictionary or the content layer.
- **A real CMS later.** Only the body of `getSectionContent` changes: it fetches the entry, checks the response at that boundary and returns the same shape. Keep secrets and `process.env` in that layer. A page calls the layer directly, not an API route of its own: the pages are prerendered at build time, when no server runs.
- **In a test.** A component test passes a dictionary group and a resolved entry as props: `resolveEntry(footerEntry, 'fi')` from `src/content/contentEntry.ts`. A browser test reads the expected text from the same dictionary or entry, not from a copy.
- **State that must stay after a language change lives in the address.** The switch goes to the same page in the other language with the same query string and hash, and a client component starts again with its first state. So a filter, a sort order or the count of loaded results that must stay after the switch is in the query string.
- **The language cookie** (`igames-language`, `src/i18n/languageCookie.ts`) only remembers the last choice for a later first visit to `/`. It holds `en` or `fi` and nothing else, and it is not HttpOnly, because the switch writes it at the click.
- **Routes and the proxy.** The pages live under `src/app/[lang]/` and are prerendered for `en` and `fi`. `src/proxy.ts` calls `routeLanguage` (`src/i18n/languageProxy.ts`) for each request except `/api/`, `/_next/` and files:
  - An English address is served from the `/en` segment by a rewrite, so `/` answers 200 with no redirect. `/en` and `/en/...` redirect with 308 to the address without `/en`, with the query string.
  - A typed visit to `/` (no referrer site) with the Finnish choice in the cookie goes to `/fi` with 307 and `Cache-Control: private, no-store`.
  - The proxy writes the cookie only on a click on a link of the site that loads a new document, which is the switch without JavaScript. A typed address does not change the choice.
  - Two request headers belong to the proxy, and it removes a client copy of each. `x-igames-language-rewrite` marks its own rewrite: with `HOSTNAME=127.0.0.1` the rewritten request passes the proxy a second time, and the marker stops the `/en` redirect there. Its value is new in each server process. `x-igames-language` gives the global not-found page the language of the address.
  - The Games page with a catalogue parameter (`category`, `suppliers`, `sort`, `shown` or `game`, listed in `src/config/catalogueAddress.ts`) is served from the state route `/[lang]/casino/state` by a rewrite, rendered on the server for each request. The address stays `/casino?…` or `/fi/casino?…`. Without such a parameter the page stays prerendered. A direct visit to `/casino/state` redirects with 308 to the Games page in its language, with the query string. A cache in front of the server must keep the query string in its key.
  - `/gallery` goes through unchanged: it is a route of the gallery build only.
- **The 404 page.** The root layout is in a dynamic segment, so a not-found file in the segment is not used. `src/app/global-not-found.tsx` (`experimental.globalNotFound` in `next.config.ts`) renders the frame, the heading, a link to the Games page and the footer in the language of the address. An unknown simple page and an unknown first segment are not routes (`dynamicParams = false`), so each answers 404.
- **A link.** `localizedRoute(path, language)` gives the typed address of a page in a language. The route types do not hold `/` or `/casino` as literals, because each page is under `[lang]`.
- **The switch** (`LanguageSwitch`) is a list of normal links, so it works without JavaScript. With JavaScript a click writes the cookie, keeps the query string and the hash, does not scroll and keeps the focus on the chosen language. Without JavaScript the query string and the hash are not kept, and the new page opens at the top: the links are prerendered and cannot know them.

## When to run which tests

Run the tests that the change can affect, and let the workflows run the rest. A result that passed stays valid while its inputs do not change.

| Moment | What to run |
| --- | --- |
| During development | The unit, component and browser tests of the code that you change: `yarn test <path>`, `yarn test:e2e <spec file> --project chromium-desktop`, `yarn test:e2e --grep "<title>"` |
| Before a push of code | `yarn verify` one time for the revision, and the browser tests that the change affects |
| A change of shared styles, layout, routing, sign-in or cookies, or an effect that is not clear | Also the critical set in each engine that the computer has: `E2E_SCOPE=critical yarn test:e2e`. Add each affected test that is outside that set. |
| A change of the test selection (tags, `repeatsTemplate`, `E2E_SCOPE`, projects, workflow jobs), or a search for a broad regression | The full set: `yarn test:e2e` |
| A change of documents only (`README.md` and Markdown files under `docs/`) | `git diff --check` and `yarn docs:check`. No build and no browser test. |

| Workflow | What it runs |
| --- | --- |
| Pull request with code | The quality checks, one build of the release package, the container test, one gallery build, and the critical set of the browser tests in Chromium. Each test runs against that one package. The job "Pull request check" gives the one result. |
| Pull request with documents only | The documents job only: the diff, the format, the local links and the anchors. Each changed path must be a document, and a renamed file counts with its old path and its new path. Each other case runs the checks of a pull request with code. |
| On demand | The same workflow with the full set in the three engines: `gh workflow run verify.yml --ref <branch> -f scope=full` |
| `main`, the merge of a pull request whose check tested the same tree | No build and no test: the deployment of the package that the pull request check tested, under the revision of `main`. [The release contract](infra/README.md#release-path) gives each condition. |
| `main`, each other case | A fresh build of the exact revision, each check and the full set in the three engines, then the deployment |

## Browser tests

- `E2E_ENGINES` selects the engines: a comma list of `chromium`, `firefox` and `webkit`. The default is all three. One engine: `E2E_ENGINES=firefox yarn test:e2e`. One project: `yarn test:e2e --project chromium-phone`.
- Chromium runs each test. Firefox and WebKit leave out the tests tagged `@chromium-only` (layout shift and zoom). Engines in `enginesWithoutStyledSelect` (`tests/helpers/tags.ts`, today Firefox) leave out the tests tagged `@styled-select`; a gallery test fails when that list no longer matches what an engine supports. A test tagged `@own-viewport` sets its own widths and runs only in the desktop project of each engine.
- `E2E_SCOPE` selects the set of tests. `full`, the default, runs each test. `critical` leaves out the tests tagged `@full-run` and the routes that have `repeatsTemplate` in `tests/helpers/routes.ts`. The pull request check runs the critical set in Chromium only. A local run and a fresh build on `main` run the full set, and the fresh build runs it in the three engines. Tag a test `@full-run` when it proves a test helper on a fixture, or when it repeats a case of the critical set with other values: the dialog test keeps 10 of its 40 window combinations in the critical set, two for each sign-in form. Set `repeatsTemplate` on a route that uses the template of an earlier row; a unit test in `src/config/__tests__/routes.test.ts` holds the list of the critical routes, so each new route is a decision.
- The width sweep runs the same plan in each engine: the 23 test widths of [verification](docs/verification.md), each media breakpoint one pixel below, at and above, and each container crossing one pixel below, at and above. It then goes back down through the breakpoint widths, so each one is crossed in both directions. A container crossing is found on the content box of the container, the size that the query compares, and also where a container gets narrower while the window grows, for example when a sidebar opens. The test annotations show the plan and each crossing.
- `allSiteRoutes` in `tests/helpers/routes.ts` lists each route with its path, status, level-one heading, sweep root, top-level landmarks and required containers. The width sweep, the window shapes, the accessibility test and the shell test cover each row of `siteRoutes`, the rows of the run, so a new route is one row, and a simple page needs only its path and heading. A required container is a component selector and the container name of its query, for example `{ container: 'game-grid', component: '<grid selector>' }`; the sweep fails when the component or its container is missing, and a container breakpoint that no row requires shows as an annotation. A test that opens the catalogue uses `gamesPagePath`, never a literal path. The shell test checks the words of the server HTML that the release checks read. `E2E_SWEEP_SCREENSHOTS=<folder>` writes one screenshot per width there.
- `expectedLayouts` in `tests/helpers/expected-layouts.ts` holds the layouts at fixed widths: the content column, the page gradient and the gallery filter dialog. These values are written as numbers, not read from the breakpoint list, so a wrong breakpoint cannot pass its own test. To add one, give a name, the server (`page` or `gallery`), the path, a function that measures one thing and the expected value at each sample width.
- `findWindowShapeFaults` in `tests/helpers/window-shapes.ts` checks a short window, a phone on its side, the 320 x 256 reflow size and text at 200%.
- Helpers for the section tasks, each proven on a fixture: `representativeSizes` (phone, tablet and desktop for interaction tests in each engine); `readStateAcrossResize` and its state readers (selections, sort, a count, a text, focus and scroll) in `tests/helpers/resize-state.ts`; the filter form presentations (sheet, drawer, sidebar) with focus, scroll and scroll lock in `tests/helpers/filter-presentation.ts`, proven on the gallery filter form; `measureGrid` (columns, card size, gaps, clipping and overlap) in `tests/helpers/grid.ts`, proven on a catalogue fixture with the real breakpoint mixins that `addGridFixture` adds to the Games page; and `checkWithEachScrollbar` in `tests/helpers/scrollbars.ts`.
- Scrollbars: Playwright starts Chromium without visible scrollbars, so a scrollbar there takes no width; `checkWithEachScrollbar` starts a second Chromium with a classic 15 px scrollbar. Firefox in Playwright takes no width for a scrollbar with each preference tried, so it checks only the overlay case and the test notes this. WebKit does not start on Linux test machines without its system libraries; in the pull request check its 600 px test passes, and the check output does not name the scrollbar type that it showed. The 600 px check shows four columns with each scrollbar type that the engine can show, and needs at least one.
- `E2E_SITE_BUNDLE=<folder>` starts `node server.js` in an unpacked release package in place of a build, and `E2E_GALLERY_PREBUILT=1` starts the gallery build that is already in `.next-gallery`. The workflows set both, so a browser job tests the bytes of the release package and builds nothing. Without them, `yarn test:e2e` builds as before.
- Time of the browser tests. The workflows run each engine in more than one job at the same time, and the builds and the quality checks run in jobs beside them. `infra/release_candidate.py` holds the engines and the number of parts of each set: 8 parts of Chromium in the critical set, and 4 parts of Chromium, 7 of Firefox and 8 of WebKit in the full set. A Chromium job runs two tests at a time, because a runner has two processors; Firefox and WebKit run one. Part _k_ of _n_ takes each _n_-th test of the list (`infra/take_part.py`), so the slow test files spread over the parts; `--shard` gave ranges of whole files, and one part held most of the dialog test. No job restores a cache: each job installs the locked packages from the registry, which takes about 35 seconds, and each browser job downloads its browser. So nothing that an earlier run left can reach the release package or its tests. The first pull request check of this structure ran the critical set in the three engines, in 22 jobs: 5 min 2 s and 60 billed minutes. Each job installed the packages (33 to 45 s), each browser job ran one test at a time (92 to 117 s for 28 to 51 tests), and jobs waited up to 130 s, because the account runs 20 jobs at a time. So a pull request check now runs Chromium only, with 12 jobs at a time. The first release with a fresh build took 6 min 38 s, with 31 s for the deployment job. The targets stay two minutes for a pull request check and 30 to 60 seconds from a merge to the verified live revision; the package job alone takes about 80 s. Before this structure, a pull request check took 4 min 4 s with 20 builds in one run, and a release 8 min 58 s. When the critical set was made, it had 313 of the 676 tests. With one job for each engine and no critical set, 273 tests took 4 min 37 s. Before that split, one job ran the three engines one after the other: 273 tests in 5.9 min, and the whole job in 8 min 55 s (before this sweep: 7 min 2 s). Development machine, with the production build: Chromium 108 tests in 23 to 39 s and Firefox 82 tests in 37 to 53 s, depending on the load (before: 66 tests in 24 s and 54 tests in 32 s). Each width sweep takes 3 to 4 s per route and engine.
- To check a section's accessibility, call `findAccessibilityViolations(page, { include: '<selector>' })` from `tests/helpers/accessibility.ts` and assert its tree with `toMatchAriaSnapshot`. Text on a gradient or an image is measured on its background pixels: the whole box of the element, with the text hidden. An image or an icon of the text colour in that box gives a false failure; then measure a narrower element that holds only the text. A reference colour below the contrast target goes into `knownContrastExceptions` with its foreground and measured ratio; any other contrast failure fails the check.
- A test that adds a node or a style to the page calls `waitForHydration(page)` from `tests/helpers/hydration.ts` first. The load event does not end hydration, and React removes a node that it finds in a part it hydrates. The helper waits for React's mark on the root element and stops with a clear message when the mark does not come; `tests/e2e/hydration.spec.ts` fails when a React update changes that mark.
- `measureLayoutShift(page, path)` returns the layout shift from load to idle (Chromium); the target is 0. `emulateSlowConnection(page)` applies a slow connection with the cache off before the page opens an address (Chromium). `setRootFontSize(page, '200%')` simulates a larger default font size. `readBoxAtCutAndAtEnd(page, path, cut)` returns the box of an element when the server HTML ends at a fixed place and its box in the full page, with the scripts blocked.
- `tests/e2e/harness.spec.ts` proves that each check fails when its fault is present.
