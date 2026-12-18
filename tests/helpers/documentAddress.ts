/**
 * Sets the address of the test document (jsdom) on this origin, without a
 * page load, as a browser shows a typed or a prepared address.
 */
export function visit(address: string): void {
  window.history.replaceState(null, '', `${window.location.origin}${address}`)
}
