import type { StaticImageData } from 'next/image'

import bellEcho from '@/assets/icons/bell-echo.svg'
import bell from '@/assets/icons/bell.svg'
import giftEcho from '@/assets/icons/gift-echo.svg'
import gift from '@/assets/icons/gift.svg'
import menu from '@/assets/icons/menu.svg'
import rewardTargetPhone from '@/assets/icons/reward-target-phone.svg'
import rewardTarget from '@/assets/icons/reward-target.svg'
import wheelEcho from '@/assets/icons/wheel-echo.svg'
import wheel from '@/assets/icons/wheel.svg'

import { joinClassNames } from '@/utils/classNames'

import styles from './HeaderIcon.module.scss'

type IconLayer = Readonly<{ file: StaticImageData; left: number; top: number }>

type IconDrawing = Readonly<{ box: number; layers: readonly IconLayer[] }>

/**
 * The painted icons of the header, as the design system draws them: a line
 * drawing and a fainter echo in a 20 or 19 px box, each layer at the centre
 * of its reference inset. The reward targets and the menu fill their box.
 */
const headerIconDrawings = {
  wheel: {
    box: 20,
    layers: [
      { file: wheel, left: 1.958, top: 1.958 },
      { file: wheelEcho, left: 2.814, top: 2.354 },
    ],
  },
  gift: {
    box: 19,
    layers: [
      { file: gift, left: 0.91, top: 1.584 },
      { file: giftEcho, left: 1.722, top: 1.958 },
    ],
  },
  bell: {
    box: 19,
    layers: [
      { file: bell, left: 3.127, top: 0.594 },
      { file: bellEcho, left: 3.938, top: 0.971 },
    ],
  },
  rewardTarget: { box: 18, layers: [{ file: rewardTarget, left: 0, top: 0 }] },
  rewardTargetPhone: { box: 18, layers: [{ file: rewardTargetPhone, left: 0, top: 0 }] },
  menu: { box: 24, layers: [{ file: menu, left: 0, top: 0 }] },
} as const satisfies Record<string, IconDrawing>

export type HeaderIconName = keyof typeof headerIconDrawings

type HeaderIconProps = Readonly<{ name: HeaderIconName; className?: string }>

/**
 * One painted icon. It is decorative: the control around it carries the
 * name. A plain img keeps the hashed address and the size of the static
 * file; the image optimizer does not process SVG.
 */
export function HeaderIcon({ name, className }: HeaderIconProps) {
  const drawing: IconDrawing = headerIconDrawings[name]
  return (
    <span
      className={joinClassNames(styles.icon, className)}
      style={{ inlineSize: drawing.box, blockSize: drawing.box }}
      aria-hidden="true"
    >
      {drawing.layers.map(({ file, left, top }, layerIndex) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={layerIndex}
          src={file.src}
          width={file.width}
          height={file.height}
          alt=""
          className={styles.layer}
          style={{ insetInlineStart: left, insetBlockStart: top }}
        />
      ))}
    </span>
  )
}
