# Delivery plan

**Goal** — A visitor opens the Games catalogue immediately, sees the reference layout, browses the whole page on a phone or desktop and can try an account-backed action in the same experience. Visual quality is the primary acceptance criterion. Demonstrate component reuse, loading and caching decisions, and authentication. Require clean lint, strict types and passing tests before sign-off.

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
| `src/app/layout.tsx`, `src/app/page.tsx` | Accessible document shell, metadata, thin routes (the home page at /, the Games page at /casino and the simple pages) and initial data composition |
| `src/components/layout/` | The page frame with a named slot for each region, the page heading and the simple page |
| `src/app/api/` | Auth library route, private reads and mutations when useful, minimal /api/health |
| `src/features/header/`, `games/`, `promotions/`, `footer/`, `account/` under `src/features/` | Feature UI, state, helpers, fixtures, styles and focused tests |
| `src/components/ui/` | Shared primitives with demonstrated reuse, e.g. dialog or rail |
| `src/lib/server/` | Server-only password, session, persistence and authorization boundaries |
| `src/sass/`, `public/` | Tokens, reset and approved assets served by URL |
| `tests/e2e/`, `tests/fixtures/` | Browser flows, stable fixtures and visual comparisons |
| `infra/`, `.github/workflows/` | Single-app container and explicitly gated delivery when needed |

Create folders only when they have real contents. Keep the route readable without creating a framework around it. Prefer SCSS Modules, CSS grid, custom properties and media or container queries. Keep public assets and fixture data stable. Use a single root package and lockfile. Add scripts for lint, type-check, tests, build, e2e and visual checks. Demonstrate that they work in a clean checkout.

**Exit check** — The app renders a semantic shell. Tests run without secret production credentials. JS is limited to real interactions. Assign a known passing revision to each specialist after the owner authorizes that commit.

### Functions, hooks and reuse

Extract meaningful logic into named, typed, independently testable units from the first use. Check existing code before introducing a helper. Keep routes and components focused on composition, rendering and event wiring. The two-consumer guideline below applies to moving UI into the shared layer. Extract feature-local units as soon as their purpose is clear.

| Responsibility | Home | Example |
| --- | --- | --- |
| Pure rules, predicates, transformations, formatting and display data | `src/features/<feature>/utils/` in modules named for the concern by the [module naming](../CLAUDE.md#module-naming) rule | `gameFiltering.ts` with `filterGames`, `gameSorting.ts` with `sortGames` |
| React state, effects and browser lifecycle | `src/features/<feature>/hooks/`, one named `use…` hook per file | `useCatalogueFilters` connects URL history to the pure filter functions |
| Distinct or repeated JSX | `src/features/<feature>/components/`, one named component per file with colocated styles | `SupplierOptions` inside the desktop sidebar and mobile sheet |
| Private reads, authorization and writes | Focused server-only modules under `src/lib/server/` | Saved-game handlers call the same session check and game ID validator |

Keep a single implementation of each rule. Derive the total and visible page from the same filtered, ordered list. Desktop and mobile controls share state and actions. Reuse typed contracts, validation schemas, constants, design tokens and test fixtures. Keep server authorization mandatory even when the browser validates input.

Keep domain logic with its owner and expose it through the feature's public exports. Promote genuinely cross-feature helpers to subject-specific modules in `src/utils/` and hooks to `src/hooks/`. Avoid catch-all utility files, pass-through wrappers and abstractions that combine unrelated behavior. Before specialists split work, the coordinator identifies the owner of each shared rule and passes the current conventions and contracts to every contributor.

### Reusable design system

Build the system before the page sections, so that the sections assemble it. Map repeated Figma values to semantic CSS custom properties in `src/sass/` for surfaces, text, actions, focus, typography, spacing, radii and motion. Consume them through SCSS Modules. Document any deliberate exceptions for unique artwork.

The design system holds each UI primitive in `src/components/ui/` from the start, and each feature stays responsible for its data and behavior.

| Primitive | Uses on the page | What it owns |
| --- | --- | --- |
| Button | Deposit, Read More, Load More and dialog actions | Variant, focus and pending treatment; a button or a link |
| IconButton | Header actions, rail controls and the phone menu button | Accessible name, target size, focus ring and an optional badge |
| CarouselDots | Promotions and editorial panel | Current slide, keyboard activation and labels |
| Dialog | Account UI, game details with sign-in, filters and phone menu | Naming, focus, Escape, focus return, placements and a view change |
| Chip | Category chips | Default and selected look, focus |
| Checkbox | Supplier filter rows | Native control, label, checked and focus states |
| Select | Sort | Native control, label and focus |
| TextField | Sign-in and registration | Label, text and password with show and hide, error state |
| Badge | Unread counts | Count, and no badge at 0 |
| Avatar | Header and account UI | Initials and a placeholder of the same size |
| ProgressBar | Level strip | Value from 0% to 100%, desktop and phone look |
| NavLink | Header and phone menu | Default and current look with the dot |
| Notice | Destinations that are not available, save results | A short accessible message |

A composite that one feature uses stays in that feature and gets a gallery entry: game tile, promotion panel, article card, provider mark, level strip and footer groups. Keep filter rules and XP content in their features. Use the same components at phone and desktop widths. Cover applicable hover, focus-visible, selected, disabled, pending and error states, including long Finnish labels and reduced motion.

**Review demo** — Provide a small local gallery in the same project using the actual components. Show variants, keyboard states and where each appears on the page. Change one focus-ring token temporarily, tab through two different controls, then reset it. Include a short README walkthrough. Keep the showcase outside the default Games view and its production bundle.

### Responsive strategy

Build one fluid layout system for the whole page, from 280 CSS px to 3840 CSS px. Each width gets the same attention. The two reference frames stay exact: the page at 1600 px and the header at 402 px.

- **Reference and own decisions.** A value from a reference frame is a verified specification. A layout at any other width is our decision. Record each such decision and its reason in [decisions](decisions.md).
- **One implementation.** The same components, state and rules serve each width. No device-specific copy of a component or of its logic. The reading order in the markup is the same at each width.
- **Fluid first.** A component is fluid from its first version. A size that changes with the width passes through the exact reference value at the reference width. A value that the frame fixes stays literal.
- **Breakpoints come from content.** A layout changes where its content stops fitting, not at a device width. Use a container query when a component depends on its own space, and a media query for the structure of the page. Keep the short list of real breakpoints in one place, `src/sass/_breakpoints.scss`, so that one edit changes a breakpoint. The tests read that list and hold no second copy. The widths in [verification](verification.md) are test points, not breakpoints.
- **Grid density.** The game grid takes its column count from the available space and a readable tile size. The column count never goes down while the window grows. The owner chose two, three, four and five columns after a comparison with real cards on the design canvas, and [decisions](decisions.md) holds the values.
- **One filter form.** The supplier and sort form exists once. The available space chooses its presentation: a sheet that fills the usable screen on the narrowest windows, a modal side drawer where there is room, and the permanent sidebar when the controls and five readable cards fit together. A change of presentation keeps the state and never opens a modal by itself.
- **Independent expectations.** A test names the layout that it expects at a fixed sample width. It does not take that expectation from the breakpoint list, so a wrong breakpoint cannot pass its own test.
- **No hidden faults.** Never hide a layout problem with a blanket overflow restriction. Only a rail or a list that is designed to scroll may scroll.
- **Stable layout.** Each image, font and late-loading part reserves its final space. The target for layout shift is 0.
- **Semantic structure.** Each part uses the HTML element that matches its meaning, at each width, so a screen reader gets the same page as the eye.
- **Design exploration.** Where the reference gives no layout and more than one good answer exists, compare alternatives visually before the build, then record the choice. A straightforward adaptation needs no exploration.

### Loading and caching in the App Router

Target a prerendered public catalogue. Record the pinned Next.js version, whether Cache Components is enabled and the production build result. Make decisions per resource and verify them against [Next.js caching](https://nextjs.org/docs/app/getting-started/caching) and [self-hosting](https://nextjs.org/docs/app/guides/self-hosting).

| Resource | First load | Reuse and freshness |
| --- | --- | --- |
| Public catalogue | Render the header, first slide, filters, count, first 20 tiles and remaining static sections into the initial HTML from local fixtures. Prerender both languages, English at `/casino` and Finnish at `/fi/casino`. Keep session checks off the critical path. | Rebuild when fixtures change. No polling, timed regeneration or extra API round trip for bundled data. Revisit revalidation only if the source becomes live. |
| Filters and pagination | The default page is prerendered. An address with a catalogue parameter is rendered on the server by the state route, which the proxy serves at the same address, so a deep link shows its games in the first HTML in each language. The browser filters, sorts and appends tiles from the bundled catalogue with no request, and existing results stay visible. | The address holds the shareable choices. A category, supplier or sort change adds a history entry; Load More and the details dialog replace the entry. Back and Forward read the address again. No `useSearchParams` reader and no Suspense fallback: the server gives the first state. A shared cache must key on the query string. |
| Artwork and fonts | Reserve space, set responsive image sizes and load critical fonts early. Identify the LCP element separately on phone and desktop. Load visible hero art eagerly and prioritize only the measured critical resource. Lazy-load offscreen images. | Prefer content-hashed assets. Change the URL when replacing cacheable art. Verify [image delivery](https://nextjs.org/docs/app/api-reference/components/image) and avoid blanket immutable caching of mutable URLs. |
| Account and saved games | Request private data on demand through [authorized handlers](https://nextjs.org/docs/app/guides/authentication). Show local progress and retry controls. Keep the public catalogue usable on slow or failed responses. | Verify each request. Send [Cache-Control: private, no-store](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control) on private responses including errors. Bypass shared caches. Update after save/remove, clear private UI on logout, expiry or user change, and discard late responses from the previous session. |

Use [localized Suspense fallbacks](https://nextjs.org/docs/app/getting-started/fetching-data) for genuine waiting. Reserve the final layout, announce pending changes and prevent duplicate submissions. Avoid simulated delays and full-page spinners for synchronous work. Verify [loading, cache isolation and quality checks](verification.md) in production mode.

## 3. Complete the reference page

1. Complete the responsive foundation first: fluid tokens, the list of real breakpoints, the width sweep, the accessibility tree check and the three browser engines. Then implement the desktop and phone headers and level strip, then the main content width, background texture, typography and spacing. Compare both header crops immediately.
2. Build the promotion and category rails, heading, sidebar, catalogue, first 20 games, result total, Load More, divider, editorial panel, providers and entire footer. Compare desktop full height before adding extra states. Each section fills its named slot of the page frame and takes its spacing from the `--layout-` names. The gallery page "Page layout" and its browser tests hold the reference position of each slot. The footer is two tasks: the footer with the language switch, then the image marks, the providers panel with the `Rail` primitive, and the footer backdrop.
3. Wire every interaction in the [behavior table](design-reference.md). Keep keyboard order, URL history for shareable choices, touch and narrow layouts coherent. Test loading, error, empty and reset paths. Never display transaction success or claim live data.
4. Sweep each section from 280 px to 3840 px when it lands, not at the end of the work. Compare the first broken width before and after each fix. Capture the precise issue, correction and regression check.

**Exit check** — No missing sections or inert controls. The 1600 px initial desktop state and the 402 px header have manually inspected evidence. The entire body works on mobile even though only the header was specified. Each tested width from 280 px to 3840 px has no unintended overflow, clipping or overlap, and each layout without a reference has a reviewed target.

## 4. Complete account behavior in the same app

Implement the [JWT and storage plan](auth.md). Guests can browse the entire catalogue. An account can save a game from its detail view, reload, find the item again and sign out. A different user cannot see it. Restore the interrupted action after authentication without duplicate writes. Recheck the untouched first view and both mobile and desktop account paths.

**Exit check** — Show a genuine server-validated action, isolated data, logout and failure cases. Keep secrets and personal information out of screenshots and logs.

## 5. Verify, review and release

Run the [verification matrix](verification.md) against a clean production build. Independently review the complete diff from the recorded baseline. Fix and rerun affected checks. Present evidence and remaining decisions to the owner. Prepare the isolated HTTPS deployment and rollback plan. Activate it only on an authorized release. Verify the exact deployed revision and all critical flows before describing the demo as live.

**End result** — A complete responsive page, reproducible private repo, review evidence, concise README and working demonstration on the approved subdomain.
