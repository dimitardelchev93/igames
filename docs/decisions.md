# Decisions

## 17 December 2026

**Assignment.** Deliver the complete first Games frame and mobile header. Match the supplied resolutions and adapt between them. Menu behavior is discretionary. All other frames, including in-game, deposit and withdrawal, are excluded. The initial brief allowed Next.js and AI assistance and specified no fixed deadline or prescribed deployment method.

**Owner decisions.** One Next.js application with JWT authentication. Use one new repository. All relevant in-page interactions should work. A separate Java application and Kafka are superseded. The intended endpoint is a dedicated Living Thread Studios subdomain.

**Proposed implementation choices.** App Router, TypeScript, Yarn, SCSS Modules, Jest, Testing Library and Playwright. Use an encrypted JWT session cookie and private saved games as the account demonstration. Keep the public view independent of authentication. Use a single embedded data file if durable account state is needed. Choose maintained compatible versions after verifying official support and record them in the lockfile. Proposed host is `igames.livingthreadstudios.com`. It has not been provisioned.

**Design interpretation.** The 402 px frame specifies a header with a progress row. Reflow the full desktop catalogue beneath it. The initial language is English. Preserve the reference account illustration when browsing as a guest. Clearly identify it as a preview on opening the account menu. Keep the private user state distinct.

For subsequent decisions, append the date, owner, reason, affected checks and superseded decision. Track open work and unverified assumptions separately.
