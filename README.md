# Games catalogue

A responsive Games page with a phone header and an account demo, in one Next.js application. The first view is the complete catalogue, and a visitor can explore it without an account.

**Live:** https://igames.livingthreadstudios.com/casino (Finnish: https://igames.livingthreadstudios.com/fi/casino)

**Status on 18 December 2026** — The Games page is built and live in English and in Finnish: the header with the phone menu, the promotions, the category strip, the catalogue with filters, sort and Load More, the article, the providers and the footer. Each header and footer destination opens a simple page. The account demo is built, and on 18 December 2026 the live site answered with accounts on: a visitor can create a throwaway account, save favourites and sign out. [Live availability](docs/auth.md#live-availability) gives the dated reading, and [run with accounts on](docs/auth.md#run-with-accounts-on) tells how to run it locally. No credentials are included.

## Quick start

Requirements: Node.js 22.18 or later (tested with 22.23.2) and Yarn classic 1.22.22. Do not use npm.

```bash
yarn install --frozen-lockfile
yarn dev                      # the site on http://localhost:3210
yarn gallery                  # the component gallery on http://localhost:3213/gallery
```

Open http://localhost:3210/casino. For another port: `yarn next dev --port <n>` or `yarn gallery --port <n>`. Use `localhost`, not `127.0.0.1`: the development server refuses its scripts to `127.0.0.1`.

A production build: `yarn build`, then `yarn start --port <n>`. The release build is `IGAMES_STANDALONE=1 yarn build`.

## Walkthrough

**The Games page, two minutes.**

1. Open `/casino` at a desktop width. Choose the category Jackpots, check a supplier and change the sort order: the result count and the grid change, and the address holds the choice. Reload: the same games come in the first HTML.
2. Press Load More two times: 60 results show, and the first 20 stay in place. Open a tile: the details dialog opens, and Escape returns focus to the tile.
3. Make the window narrower than 1100 px: the sidebar becomes a Filters button, and the form opens as a drawer or, on a phone width, as a full-screen sheet. The selections stay.
4. In the footer, choose Suomi: the page opens at `/fi/casino` with the same filters, sort order and loaded results.
5. Open Rewards or Info centre in the header: its panel opens. A visitor with no account sees Log in and Create account in the header and an empty list; for a signed-in account the list holds its items, and the count goes to 0.

**The component gallery, two minutes.**

1. Run `yarn gallery` and open http://localhost:3213/gallery.
2. In "One token, every component", pick Cyan. Press Tab from the colour choice: Deposit and the Rewards button both show a cyan focus ring. Press "Restore default": the ring is brand pink again. Both controls read one token, `--focus-ring-color`.
3. In Dialog, press "Open game details". Focus is on "Save to favourites". Tab and Shift+Tab stay in the dialog. Activate "Save to favourites": the same dialog shows the sign-in view with focus in Alias. Press Escape: focus returns to the opener.
4. In Dialog, open "Filters" in a window below 600 px: the form fills the screen and "Show results" stays in view. Widen the window past 1100 px with the form open: the dialog closes and focus moves to the same control in the sidebar.
5. In "Reference check", compare each control with the 1600 px reference on its reference background.

## Test commands

| Command | What it does |
| --- | --- |
| `yarn verify:quality` | Type check, lint, format check, document links and unit tests, with no build |
| `yarn verify` | `yarn verify:quality`, then the production build |
| `yarn test <path>` | Unit and component tests (Jest, Testing Library) |
| `yarn playwright install chromium firefox webkit` | Downloads the browsers for the browser tests into the user cache. WebKit also needs system libraries |
| `yarn test:e2e` | Builds and starts the production server and the gallery build, and runs the Playwright tests in Chromium, Firefox and WebKit |
| `E2E_ENGINES=chromium E2E_SCOPE=critical yarn test:e2e` | The critical set in one engine |
| `yarn docs:check` | The format and the local links of `README.md` and `docs/` |

### When to run which tests

| Moment | What to run |
| --- | --- |
| During development | The tests of the code that you change: `yarn test <path>`, `yarn test:e2e <spec file> --project chromium-desktop` |
| Before a push of code | `yarn verify` one time for the revision, and the browser tests that the change affects |
| A change of shared styles, layout, routing, sign-in or cookies | Also the critical set in each engine that the computer has: `E2E_SCOPE=critical yarn test:e2e` |
| A change of the test selection, or a search for a broad regression | The full set: `yarn test:e2e` |
| A change of documents only | `git diff --check` and `yarn docs:check` |

[Verification](docs/verification.md) gives what each workflow runs, the browser test helpers and the measured results.

## Limitations

- The body below the phone header is a responsive interpretation: the reference gives only the header at 402 px.
- The catalogue, the promotions, the rewards and the notifications are demo data. Records 21 to 73 repeat the 21 supplied pictures with a visible number.
- No game can be played. No wagering, no money movement, no real balance and no licence.
- Accounts are a demo with no real value, no email and no password reset. [Live availability](docs/auth.md#live-availability) tells whether they are on at the live site.
- At a larger text size a few header and toolbar parts can still move by up to a few pixels while the page loads ([layout stability](docs/architecture.md#layout-stability)).
- Some reference text colours stay below 4.5:1 contrast as drawn; [the design reference](docs/design-reference.md#intentional-differences) lists them.
- The browser tests run in Chromium, Firefox and WebKit on emulated devices. No real phone and no manual screen reader pass is recorded ([planned checks](docs/verification.md#checks)).

## Guides

- [Architecture](docs/architecture.md) — rendering, data flow, loading and caching, reusable components, responsive rules, localization and account boundaries.
- [Authentication and storage](docs/auth.md) — the account dialogs and states, favourites, the signed session token, cookies, revocation, SQLite, scrypt and limitations.
- [Design reference](docs/design-reference.md) — measurements, assets, responsive adaptations, interactions, demo data, attribution and intentional differences.
- [Verification and release](docs/verification.md) — commands, CI coverage, accessibility, visual and performance checks, and release and rollback.
- [Publishing](infra/README.md) — the release path, the server administration and the accounts runbook.
- [CLAUDE.md](CLAUDE.md) — project conventions.

## Structure

| Path | Content |
| --- | --- |
| `src/app/` | Routes only: `[lang]/` holds the root layout and each page in each language, `gallery/` the gallery route, `api/` the health and account routes |
| `src/features/<feature>/` | Feature components, hooks, rules, fixtures and tests: header, games, promotions, article, providers, footer, account |
| `src/components/ui/`, `src/components/layout/` | The design system primitives, and the page frame |
| `src/content/` | The mock CMS: content entries, the catalogue and the picture files |
| `src/i18n/` | Languages, language addresses, the language cookie and the dictionaries |
| `src/lib/server/` | Server-only account code |
| `src/sass/`, `src/fonts/`, `public/fonts/` | Tokens, palette, type styles, breakpoints and layout mixins; the web fonts and their licences |
| `src/gallery/` | The component gallery entries |
| `tests/e2e/`, `tests/helpers/` | Playwright tests and their helpers |
| `scripts/`, `infra/` | The document check and the password hash script; the release package, the release decision and the server receiver |

Unit and component tests sit beside the code in `__tests__/` folders. The `@/` import alias points to `src/`.
