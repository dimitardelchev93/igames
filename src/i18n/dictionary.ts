import type { englishDictionary } from './dictionaries/en'

type WidenedText<Shape> = {
  readonly [Key in keyof Shape]: Shape[Key] extends string ? string : WidenedText<Shape[Key]>
}

/**
 * The shape of the English dictionary with each text widened to `string`.
 * Each language satisfies it, so a key that one language lacks, or holds in
 * excess, is a type error.
 */
export type Dictionary = WidenedText<typeof englishDictionary>
