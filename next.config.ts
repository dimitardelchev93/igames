import path from 'node:path'
import type { NextConfig } from 'next'

/**
 * Worktrees live inside the main checkout, so a parent folder can hold its own
 * lockfile. Pinning both roots to this folder stops Next.js from taking that
 * parent for the workspace root.
 */
const projectRoot = import.meta.dirname

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  sassOptions: {
    loadPaths: [path.join(projectRoot, 'src')],
  },
  /**
   * `next dev` keeps the version-matched docs block in AGENTS.md (agentRules,
   * on by default). Upgrade reminders stay off, so agents do not start
   * dependency upgrades; this experimental key disables a feature.
   */
  experimental: {
    agentUpgrade: false,
  },
}

export default nextConfig
