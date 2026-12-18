/**
 * The window sizes for interaction tests in each engine: the menu, the
 * filter sheet, the drawer, the carousels, Load More and the dialogs use
 * these, so their results compare. The phone and the desktop are the two
 * reference frames; the tablet is a portrait tablet.
 */
export const representativeSizes = {
  phone: { width: 402, height: 874 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1600, height: 900 },
} as const satisfies Record<string, Readonly<{ width: number; height: number }>>

export type RepresentativeSize = keyof typeof representativeSizes

export type WindowSize = (typeof representativeSizes)[RepresentativeSize]
