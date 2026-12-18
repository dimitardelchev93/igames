/**
 * Merges repeated slashes in the path of the address bar, with no new
 * request. The live front merges them before a request reaches the server,
 * so the page of `/fi/casino` can load at `/fi//casino`. The router reads a
 * path that starts with `//` as an address on another site and fails as it
 * starts; this script runs before the router starts.
 */
export const mergeRepeatedSlashesScript = `(function () {
  var address = window.location
  var path = address.pathname.replace(/\\/{2,}/g, '/')
  if (path !== address.pathname) {
    window.history.replaceState(window.history.state, '', path + address.search + address.hash)
  }
})()`

/**
 * The id of the cleanup script. Each root document, the layout of the
 * language segment and the global not-found page, renders the script once
 * with the `beforeInteractive` strategy.
 */
export const addressCleanupScriptId = 'merge-repeated-slashes'
