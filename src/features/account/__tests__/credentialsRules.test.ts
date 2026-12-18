import { findFieldErrors, normalizeAliasInput } from '../credentialsRules'

describe('findFieldErrors', () => {
  it.each([
    ['', 'aliasRequired'],
    ['   ', 'aliasRequired'],
    ['me@example.com', 'aliasEmail'],
    ['ab', 'aliasLength'],
    ['a'.repeat(21), 'aliasLength'],
    ['lucky star', 'aliasCharacters'],
    ['äiti', 'aliasCharacters'],
  ])('refuses the alias %j with %s', (alias, error) => {
    expect(findFieldErrors(alias, 'synthetic-pass').alias).toBe(error)
  })

  it('accepts an alias in any case with space around it, as the server stores it', () => {
    expect(findFieldErrors('  Lucky_Star-7 ', 'synthetic-pass')).toEqual({})
    expect(normalizeAliasInput('  Lucky_Star-7 ')).toBe('lucky_star-7')
  })

  it('counts the password in code points after NFKC, 8 to 128', () => {
    expect(findFieldErrors('lucky-star', '').password).toBe('passwordRequired')
    expect(findFieldErrors('lucky-star', '1234567').password).toBe('passwordLength')
    expect(findFieldErrors('lucky-star', '😀😀😀😀😀😀😀😀').password).toBeUndefined()
    expect(findFieldErrors('lucky-star', 'x'.repeat(129)).password).toBe('passwordLength')
  })
})
