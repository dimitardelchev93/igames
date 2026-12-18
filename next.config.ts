import path from 'node:path'
import type { NextConfig } from 'next'

/**
 * Worktrees live inside the main checkout, so a parent folder can hold its own
 * lockfile. Pinning both roots to this folder stops Next.js from taking that
 * parent for the workspace root.
 */
const projectRoot = import.meta.dirname

/**
 * The local component gallery is a route only when IGAMES_GALLERY=1: its page
 * file ends in `.gallery.tsx`, which is a page extension only then. That build
 * writes to its own folder, so `.next` and the release package never hold it.
 */
const galleryBuildConfig: NextConfig =
  process.env.IGAMES_GALLERY === '1'
    ? { pageExtensions: ['gallery.tsx', 'tsx', 'ts', 'jsx', 'js'], distDir: '.next-gallery' }
    : {}

const nextConfig: NextConfig = {
  ...(process.env.IGAMES_STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  ...galleryBuildConfig,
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
    /**
     * The root layout is in a dynamic segment (`src/app/[lang]/`), so only
     * the global not-found page, `src/app/global-not-found.tsx`, gives a 404
     * with the frame and the footer; a not-found file in the segment is not
     * used for an address that no route matches.
     */
    globalNotFound: true,
  },
}

export default nextConfig
