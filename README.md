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
yarn playwright install chromium
```

The second command downloads the browser for the browser tests into the user cache. It installs no system packages.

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
| `yarn test:e2e` | Builds, starts the production server on port 3211 (or `E2E_PORT`) and runs Playwright at 1600 × 900 and 402 × 874 |
| `yarn verify` | Type check, lint, format check, unit tests and build in sequence |

### Structure

| Path | Content |
| --- | --- |
| `src/app/` | Routes only: `layout.tsx`, `page.tsx`, `not-found.tsx`, `api/health/route.ts` |
| `src/config/` | Shared constants, such as the id of the main landmark |
| `src/features/<feature>/` | Feature components, hooks, helpers and their tests |
| `src/sass/` | Design tokens, reset, breakpoint and focus mixins, global styles |
| `src/fonts/` | Font declarations, one CSS variable per family |
| `tests/e2e/` | Playwright tests |
| `tests/setup/` | Jest setup |

Unit and component tests sit beside the code in `__tests__/` folders. Jest uses jsdom by default; a test of server code, such as a route handler, starts with the `/** @jest-environment node */` docblock. The `@/` import alias points to `src/`. SCSS Modules load shared partials with `@use 'sass/<name>'`. Folders are added only when they have real content.
