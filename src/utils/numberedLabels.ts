/**
 * One label for each of `count` numbered things, from a template that holds
 * `{index}` and `{count}`, for example "Slide {index} of {count}". The index
 * counts from 1.
 */
export function numberedLabels(template: string, count: number): string[] {
  return Array.from({ length: count }, (_, position) =>
    template.replaceAll('{index}', String(position + 1)).replaceAll('{count}', String(count)),
  )
}
