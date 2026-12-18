import { siteFontFiles } from './siteFonts'

/**
 * A preload link for each web font file. React places each link in the head
 * of the server HTML, so the fonts load with the document and are ready at
 * the first paint on a normal connection. Each root layout renders it, the
 * not-found document included: a call to `preload()` from `react-dom` there
 * reaches only the data stream, not the HTML.
 */
export function SiteFontPreloads() {
  return siteFontFiles.map((file) => (
    <link
      key={file}
      rel="preload"
      href={file}
      as="font"
      type="font/woff2"
      crossOrigin="anonymous"
    />
  ))
}
