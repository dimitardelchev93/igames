/**
 * The boundary check of an address of another site, such as a CMS value that
 * becomes a link: it returns the address in its normal form only when it is
 * an absolute https address with no user name or password. Anything else
 * throws, so a wrong content value stops the build. `subject` names the value
 * in the error, for example "A provider address".
 */
export function requirePlainHttpsAddress(address: string, subject: string): string {
  const url = new URL(address)
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error(`${subject} must be a plain https address, got "${address}".`)
  }
  return url.href
}
