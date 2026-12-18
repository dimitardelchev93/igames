import type { StaticImageData } from 'next/image'

import type { Picture, PictureId } from '@/features/games/types/catalogue'

import picture24HourGrandPrix240 from '../../assets/games/24-hour-grand-prix-240.webp'
import picture24HourGrandPrix330 from '../../assets/games/24-hour-grand-prix-330.webp'
import picture10001Nights240 from '../../assets/games/10-001-nights-240.webp'
import picture10001Nights330 from '../../assets/games/10-001-nights-330.webp'
import arcadeBomb240 from '../../assets/games/arcade-bomb-240.webp'
import arcadeBomb330 from '../../assets/games/arcade-bomb-330.webp'
import blueDiamond240 from '../../assets/games/blue-diamond-240.webp'
import blueDiamond330 from '../../assets/games/blue-diamond-330.webp'
import cashVolt240 from '../../assets/games/cash-volt-240.webp'
import cashVolt330 from '../../assets/games/cash-volt-330.webp'
import reactoonz240 from '../../assets/games/reactoonz-240.webp'
import reactoonz330 from '../../assets/games/reactoonz-330.webp'
import sweetBonanza240 from '../../assets/games/sweet-bonanza-240.webp'
import sweetBonanza330 from '../../assets/games/sweet-bonanza-330.webp'
import sweetBonanza1000240 from '../../assets/games/sweet-bonanza-1000-240.webp'
import sweetBonanza1000330 from '../../assets/games/sweet-bonanza-1000-330.webp'
import sugarRush1000240 from '../../assets/games/sugar-rush-1000-240.webp'
import sugarRush1000330 from '../../assets/games/sugar-rush-1000-330.webp'
import moonPrincess240 from '../../assets/games/moon-princess-240.webp'
import moonPrincess330 from '../../assets/games/moon-princess-330.webp'
import bombuster240 from '../../assets/games/bombuster-240.webp'
import bombuster330 from '../../assets/games/bombuster-330.webp'
import luckyValentine240 from '../../assets/games/lucky-valentine-240.webp'
import luckyValentine330 from '../../assets/games/lucky-valentine-330.webp'
import masquerade240 from '../../assets/games/masquerade-240.webp'
import masquerade330 from '../../assets/games/masquerade-330.webp'
import luckyFridays240 from '../../assets/games/lucky-fridays-240.webp'
import luckyFridays330 from '../../assets/games/lucky-fridays-330.webp'
import goldenLotus240 from '../../assets/games/golden-lotus-240.webp'
import goldenLotus330 from '../../assets/games/golden-lotus-330.webp'
import rainbowJackpots240 from '../../assets/games/rainbow-jackpots-240.webp'
import rainbowJackpots330 from '../../assets/games/rainbow-jackpots-330.webp'
import kingsJackpots240 from '../../assets/games/kings-jackpots-240.webp'
import kingsJackpots330 from '../../assets/games/kings-jackpots-330.webp'
import rainbowJackpotsPowerLines240 from '../../assets/games/rainbow-jackpots-power-lines-240.webp'
import rainbowJackpotsPowerLines330 from '../../assets/games/rainbow-jackpots-power-lines-330.webp'
import esqueletoMariachi240 from '../../assets/games/esqueleto-mariachi-240.webp'
import esqueletoMariachi330 from '../../assets/games/esqueleto-mariachi-330.webp'
import dragonsLuckDeluxe240 from '../../assets/games/dragons-luck-deluxe-240.webp'
import dragonsLuckDeluxe330 from '../../assets/games/dragons-luck-deluxe-330.webp'
import goldenTsar240 from '../../assets/games/golden-tsar-240.webp'
import goldenTsar330 from '../../assets/games/golden-tsar-330.webp'

/**
 * The widths of the prepared variants. Each file has the aspect ratio 3:4 of
 * the tile art, and the widest is the width of the originals.
 */
export const pictureVariantWidths = [240, 330] as const

/**
 * A picture asset of the mock CMS: the prepared WebP variants of one tile
 * picture, narrowest first. The static import gives each file a
 * content-hashed URL, so the browser can cache it for a long time and the
 * server does no image work.
 */
function pictureEntry(id: PictureId, narrow: StaticImageData, wide: StaticImageData): Picture {
  const [narrowWidth, wideWidth] = pictureVariantWidths
  return {
    id,
    width: wideWidth,
    height: (wideWidth * 4) / 3,
    variants: [
      { width: narrowWidth, src: narrow.src },
      { width: wideWidth, src: wide.src },
    ],
  }
}

/**
 * The 21 tile pictures. A repeat of a game uses the picture of its first
 * record, and the page draws the repeat number over it.
 */
export const pictureEntries: readonly Picture[] = [
  pictureEntry('24-hour-grand-prix', picture24HourGrandPrix240, picture24HourGrandPrix330),
  pictureEntry('10-001-nights', picture10001Nights240, picture10001Nights330),
  pictureEntry('arcade-bomb', arcadeBomb240, arcadeBomb330),
  pictureEntry('blue-diamond', blueDiamond240, blueDiamond330),
  pictureEntry('cash-volt', cashVolt240, cashVolt330),
  pictureEntry('reactoonz', reactoonz240, reactoonz330),
  pictureEntry('sweet-bonanza', sweetBonanza240, sweetBonanza330),
  pictureEntry('sweet-bonanza-1000', sweetBonanza1000240, sweetBonanza1000330),
  pictureEntry('sugar-rush-1000', sugarRush1000240, sugarRush1000330),
  pictureEntry('moon-princess', moonPrincess240, moonPrincess330),
  pictureEntry('bombuster', bombuster240, bombuster330),
  pictureEntry('lucky-valentine', luckyValentine240, luckyValentine330),
  pictureEntry('masquerade', masquerade240, masquerade330),
  pictureEntry('lucky-fridays', luckyFridays240, luckyFridays330),
  pictureEntry('golden-lotus', goldenLotus240, goldenLotus330),
  pictureEntry('rainbow-jackpots', rainbowJackpots240, rainbowJackpots330),
  pictureEntry('kings-jackpots', kingsJackpots240, kingsJackpots330),
  pictureEntry(
    'rainbow-jackpots-power-lines',
    rainbowJackpotsPowerLines240,
    rainbowJackpotsPowerLines330,
  ),
  pictureEntry('esqueleto-mariachi', esqueletoMariachi240, esqueletoMariachi330),
  pictureEntry('dragons-luck-deluxe', dragonsLuckDeluxe240, dragonsLuckDeluxe330),
  pictureEntry('golden-tsar', goldenTsar240, goldenTsar330),
]
