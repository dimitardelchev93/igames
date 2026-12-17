# Decisions

## 17 December 2026

**Assignment.** Deliver the complete first Games frame and mobile header. Match the supplied resolutions and adapt between them. Menu behavior is discretionary. All other frames, including in-game, deposit and withdrawal, are excluded. The initial brief allowed Next.js and AI assistance and specified no fixed deadline or prescribed deployment method.

**Owner decisions.** One Next.js application with JWT authentication. Use one new repository. All relevant in-page interactions should work. A separate Java application and Kafka are superseded. The intended endpoint is a dedicated Living Thread Studios subdomain.

**Proposed implementation choices.** App Router, TypeScript, Yarn, SCSS Modules, Jest, Testing Library and Playwright. Use an encrypted JWT session cookie and private saved games as the account demonstration. Keep the public view independent of authentication. Use a single embedded data file if durable account state is needed. Choose maintained compatible versions after verifying official support and record them in the lockfile. Proposed host is `igames.livingthreadstudios.com`. It has not been provisioned.

**Design interpretation.** The 402 px frame specifies a header with a progress row. Reflow the full desktop catalogue beneath it. The initial language is English. Preserve the reference account illustration when browsing as a guest. Clearly identify it as a preview on opening the account menu. Keep the private user state distinct.

**17 December 2026 — Owner additions.** Build a reusable design system across the Games page and demonstrate it during review. Make initial loading and cache behavior explicit so that a fast public catalogue can coexist with private account data. Require zero ESLint errors or warnings, strict TypeScript with zero diagnostics and meaningful tests for the behavior delivered. The [delivery plan](master-plan.md) proposes a local component gallery and per-resource loading policies. The [verification guide](verification.md) includes the proposed guest Playwright test. These additions preserve the original frame scope and first view.

**17 December 2026 — Owner requirement for code reuse.** Extract meaningful logic into named helpers, hooks and components from the first use. Keep one authoritative implementation per rule so changes apply consistently across layouts and features. The [placement rules](master-plan.md#functions-hooks-and-reuse) and [duplication review](verification.md#required-quality-checks) apply to every contribution and the integrated application. This extends the existing shared UI convention.

For subsequent decisions, append the date, owner, reason, affected checks and superseded decision. Track open work and unverified assumptions separately.
