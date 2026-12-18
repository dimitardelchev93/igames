import { getDictionary } from '@/i18n/dictionaryLoader'

import { AccountDemos } from '../AccountDemos'
import type { GalleryEntry } from '../galleryEntry'

function AccountExamples() {
  return <AccountDemos text={getDictionary('en').account} />
}

export const accountGalleryEntry: GalleryEntry = {
  id: 'account',
  title: 'Account',
  summary:
    'The account parts of the site, with fixed answers in place of the account API. "Log in" and "Create account" are two views of one centre dialog with a line that changes the view; the typed values stay. The form checks the alias and the password inline, shows one message for a refusal of the server, and ignores a second press while it submits. After a registration a short view confirms the account. Favourites is a list in the same dialog. In the game details, a guest who saves sees "Sign in to save" in place of the details. "Saved to favourites" shows only after the server confirmed the save. A failed read is not an empty list: it says so and offers Retry. An outage of the account service offers Retry, and a sign-out that the server did not confirm offers "Log out again".',
  placements: [
    { variant: 'account dialog', uses: ['Header account panel and phone menu on each page'] },
    { variant: 'save action', uses: ['Game details on the Games page'] },
    { variant: 'gate', uses: ['Deposit, Banking and Profile while accounts are on'] },
  ],
  Examples: AccountExamples,
}
