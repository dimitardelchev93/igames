/**
 * The public markup attributes of a rail. This module holds only names, so a
 * Server Component can import them and gets the string, which it does not
 * get from a client module.
 */

/**
 * The list item of the current slide of a rail with pagination. Exactly one
 * item has it after hydration, and it moves together with the current dot.
 * The server HTML has none.
 */
export const currentSlideAttribute = 'data-current-slide'
