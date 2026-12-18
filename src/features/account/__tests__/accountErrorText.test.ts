import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import { describeCredentialsProblem } from '../accountErrorText'

describe('describeCredentialsProblem', () => {
  const english = englishDictionary.account

  it('gives one form message for a wrong alias or password, and the alias field for a taken alias', () => {
    expect(
      describeCredentialsProblem(
        { code: 'invalid_credentials', message: '', status: 401 },
        english,
        'en',
      ),
    ).toEqual({ field: null, message: english.errors.invalidCredentials })
    expect(
      describeCredentialsProblem({ code: 'alias_taken', message: '', status: 409 }, english, 'en'),
    ).toEqual({ field: 'alias', message: english.errors.aliasTaken })
  })

  it('gives the wait of a rate limit in whole minutes, rounded up, in each language', () => {
    const limited = { code: 'rate_limited', message: '', status: 429 } as const
    expect(
      describeCredentialsProblem({ ...limited, retryAfterSeconds: 61 }, english, 'en').message,
    ).toBe('Too many attempts. Try again in 2 minutes.')
    expect(
      describeCredentialsProblem({ ...limited, retryAfterSeconds: 5 }, english, 'en').message,
    ).toBe('Too many attempts. Try again in 1 minute.')
    expect(describeCredentialsProblem(limited, finnishDictionary.account, 'fi').message).toBe(
      'Liian monta yritystä. Yritä uudelleen 1 minuutin kuluttua.',
    )
  })

  it.each([
    ['registration_closed', 'registrationClosed'],
    ['server_busy', 'serverBusy'],
    ['network_error', 'network'],
    ['internal_error', 'unexpected'],
  ] as const)('gives %s the form message %s', (code, key) => {
    expect(describeCredentialsProblem({ code, message: '', status: 503 }, english, 'en')).toEqual({
      field: null,
      message: english.errors[key],
    })
  })
})
