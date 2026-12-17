# Delivery plan

**Goal** — A reviewer opens the Games catalogue immediately, sees the reference layout, browses the whole page on a phone or desktop and can try an account-backed action in the same experience. Visual quality is the primary acceptance criterion. Authentication is an additional demonstration.

## 1. Confirm the reference and establish a baseline

- Inspect the two target frames against the [inventory](design-reference.md). Maintain a coverage table with node, viewport, state, owner, behavior, test, comparison artifact and outstanding difference. Include every row in the inventory.
- Read the available design properties and obtain permitted exports. Track source node, name, scale, dimensions, hash and use for each asset. Save unmodified originals privately. Keep only authorized runtime derivatives in the project. Get real font families, weights, icons, cards, promotional art, marks, textures and provider logos. Report substitutions and access problems promptly. Never use a screenshot of the page as the implementation.
- Distinguish frame facts from inferred interactions. Record the status of the 53 unseen games, other slides, overflow chips and copy. Use deterministic fixtures for unsupplied data. Keep the default reference stable.
- Verify the repository root, baseline revision, clean state and package tools. Record the original commit for the final review. Decide file ownership, stable IDs, asset names, routes, CSS tokens and the data contract before parallel work.

**Exit check** — Both frames are mapped, uncertainties have owners and the root is isolated. Missing artwork may allow structural work. It prevents a final visual sign-off until resolved or explicitly accepted.

## 2. Establish one runnable application

Use a maintained patched release of Next.js App Router with compatible React, strict TypeScript and Yarn. Record exact resolved versions, supported Node and Yarn versions. Pin and test a clean install in CI. Scaffold safely in the populated repo, preserving its instructions and Git history. Do not blindly run an initializer that requires an empty directory.

| Area | Responsibility |
| --- | --- |
| `src/app/layout.tsx`, `src/app/page.tsx` | Accessible document shell, metadata, thin route at / and initial data composition |
| `src/app/api/` | Auth library route, private reads and mutations when useful, minimal /api/health |
| `src/features/header/`, `games/`, `promotions/`, `footer/`, `account/` under `src/features/` | Feature UI, state, helpers, fixtures, styles and focused tests |
| `src/components/ui/` | Shared primitives with demonstrated reuse, e.g. dialog or rail |
| `src/lib/server/` | Server-only password, session, persistence and authorization boundaries |
| `src/sass/`, `public/` | Tokens, reset and approved assets served by URL |
| `tests/e2e/`, `tests/fixtures/` | Browser flows, stable fixtures and visual comparisons |
| `infra/`, `.github/workflows/` | Single-app container and explicitly gated delivery when needed |

Create folders only when they have real contents. Keep the route readable without creating a framework around it. Prefer SCSS Modules, CSS grid, custom properties and media or container queries. Keep public assets and fixture data stable. Use a single root package and lockfile. Add scripts for lint, type-check, tests, build, e2e and visual checks. Demonstrate that they work in a clean checkout.

**Exit check** — The app renders a semantic shell. Tests run without secret production credentials. JS is limited to real interactions. Assign a known passing revision to each specialist after the owner authorizes that commit.

## 3. Complete the reference page

1. Implement the desktop and phone headers and level strip, then the main content width, background texture, typography and spacing. Compare both header crops immediately.
2. Build the promotion and category rails, heading, sidebar, catalogue, first 20 games, result total, Load More, divider, editorial panel, providers and entire footer. Compare desktop full height before adding extra states.
3. Wire every interaction in the [behavior table](design-reference.md). Keep keyboard order, URL history for shareable choices, touch and narrow layouts coherent. Test loading, error, empty and reset paths. Never display transaction success or claim live data.
4. Reflow at intermediate widths. Compare the first broken width before and after each breakpoint fix. Capture the precise issue, correction and regression check.

**Exit check** — No missing sections or inert controls. The 1600 px initial desktop state and the 402 px header have manually inspected evidence. The entire body works on mobile even though only the header was specified.

## 4. Complete account behavior in the same app

Implement the [JWT and storage plan](auth.md). Guests can browse the entire catalogue. An account can save a game from its detail view, reload, find the item again and sign out. A different user cannot see it. Restore the interrupted action after authentication without duplicate writes. Recheck the untouched first view and both mobile and desktop account paths.

**Exit check** — Show a genuine server-validated action, isolated data, logout and failure cases. Keep secrets and personal information out of screenshots and logs.

## 5. Verify, review and release

Run the [verification matrix](verification.md) against a clean production build. Independently review the complete diff from the recorded baseline. Fix and rerun affected checks. Present evidence and remaining decisions to the owner. Prepare the isolated HTTPS deployment and rollback plan. Activate it only on an authorized release. Verify the exact deployed revision and all critical flows before describing the demo as live.

**End result** — A complete responsive page, reproducible private repo, review evidence, concise README and working demonstration on the approved subdomain. No unrequested email or submission.
