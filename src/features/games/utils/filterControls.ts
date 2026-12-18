/**
 * The attribute that names a control of the filter form in each of its
 * presentations: a supplier ID, `sort` or `filters-button`. When a resize
 * hides the control with focus, focus moves to the control with the same
 * name in the presentation that shows.
 */
export const filterControlAttribute = 'data-filter-control'

export const sortControlName = 'sort'
export const filtersButtonControlName = 'filters-button'

export function findFilterControl(
  container: ParentNode | null | undefined,
  name: string,
): HTMLElement | null {
  return container?.querySelector<HTMLElement>(`[${filterControlAttribute}="${name}"]`) ?? null
}

export function readFilterControlName(element: Element | null): string | null {
  return (
    element?.closest(`[${filterControlAttribute}]`)?.getAttribute(filterControlAttribute) ?? null
  )
}
