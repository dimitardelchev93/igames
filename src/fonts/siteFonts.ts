/**
 * The web font files of the site in `public/fonts/`, one for each face of
 * `src/sass/_fonts.scss`. Each name holds the first ten hex digits of the
 * SHA-256 of the file, so a changed file gets a new address and the address
 * can be cached for good. The order is the preload order: on a slow
 * connection only the first files arrive before the first paint, so Inter,
 * which most interface text uses, comes first and the heading face second.
 */
export const siteFontFiles = [
  '/fonts/inter-latin.b7d69bafd0.woff2',
  '/fonts/archivo-900-latin.915d42340c.woff2',
  '/fonts/poppins-400-latin.3dc5d0c524.woff2',
  '/fonts/poppins-500-latin.289e0afc8b.woff2',
  '/fonts/poppins-700-latin.197a3cbd72.woff2',
  '/fonts/cousine-700-latin.13cf61f6bd.woff2',
  '/fonts/archivo-black-400-latin.4eca2abdbb.woff2',
  '/fonts/poppins-800-latin.4ef5511d8e.woff2',
  '/fonts/poppins-900-latin.d1ebe21db0.woff2',
] as const
