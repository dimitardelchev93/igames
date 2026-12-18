import type { Supplier } from '@/features/games/types/catalogue'

/**
 * The supplier entries of the mock CMS, in the order of the supplier list.
 * Novomatic has a provider mark but no row in the filter form, so it comes
 * last and selects no game.
 */
export const supplierEntries: readonly Supplier[] = [
  { id: '3-oaks-gaming', name: '3 Oaks Gaming', inFilterForm: true },
  { id: 'big-time-gaming', name: 'Big Time Gaming', inFilterForm: true },
  { id: 'evolution-gaming', name: 'Evolution Gaming', inFilterForm: true },
  { id: 'habanero', name: 'Habanero', inFilterForm: true },
  { id: 'netent', name: 'NetEnt', inFilterForm: true },
  { id: 'nolimit-city', name: 'Nolimit City', inFilterForm: true },
  { id: 'one-game', name: 'One Game', inFilterForm: true },
  { id: 'play-n-go', name: "Play'n Go", inFilterForm: true },
  { id: 'playtech', name: 'Playtech', inFilterForm: true },
  { id: 'pragmatic-play', name: 'Pragmatic Play', inFilterForm: true },
  { id: 'quickspin', name: 'Quickspin', inFilterForm: true },
  { id: 'red-tiger', name: 'Red Tiger', inFilterForm: true },
  { id: 'relax-gaming', name: 'Relax Gaming', inFilterForm: true },
  { id: 'slotmill', name: 'Slotmill', inFilterForm: true },
  { id: 'spinomenal', name: 'Spinomenal', inFilterForm: true },
  { id: 'spribe', name: 'Spribe', inFilterForm: true },
  { id: 'tom-horn', name: 'Tom Horn', inFilterForm: true },
  { id: 'novomatic', name: 'Novomatic', inFilterForm: false },
]
