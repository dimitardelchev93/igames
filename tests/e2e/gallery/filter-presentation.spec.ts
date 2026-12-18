import { expect, test, type Page } from '@playwright/test'

import {
  closeFilterForm,
  openFilterForm,
  readFilterFormState,
  resizeFilterForm,
  type FilterFormParts,
} from '../../helpers/filter-presentation'
import { gallerySection, openGallery } from '../../helpers/gallery'
import { setWindowSize } from '../../helpers/layout'
import { representativeSizes } from '../../helpers/representative-sizes'
import {
  readCheckedValues,
  readCount,
  readFocusedControl,
  readSelectValues,
  readStateAcrossResize,
  readText,
} from '../../helpers/resize-state'
import { ownViewportTag } from '../../helpers/tags'

const { phone, tablet, desktop } = representativeSizes

/**
 * The filter form demo of the gallery: a sheet below 600 px, a drawer from
 * 600 px and a sidebar from 1100 px.
 */
const demoForm: FilterFormParts = {
  dialogName: 'Filters',
  sidebarName: 'Filters',
  opener: (page) =>
    gallerySection(page, 'Dialog').getByRole('button', { name: /^Filters \(\d+\)$/ }),
}

const formScope = '[data-filter-form]'
const supplier3 = { kind: 'input checkbox', label: 'Demo supplier 3' }

async function openGalleryAt(page: Page, size: Readonly<{ width: number; height: number }>) {
  await setWindowSize(page, size.width, size.height)
  await openGallery(page)
  await demoForm.opener(page).scrollIntoViewIfNeeded()
}

test.describe('Filter presentation helpers on the gallery form', { tag: [ownViewportTag] }, () => {
  test('follow the form from sheet to drawer to sidebar with focus, scroll and lock', async ({
    page,
  }) => {
    await openGalleryAt(page, phone)
    const closed = await readFilterFormState(page, demoForm)
    expect(closed).toMatchObject({ presentation: 'closed', scrollLocked: false })

    const sheet = await openFilterForm(page, demoForm)
    expect(sheet).toMatchObject({
      presentation: 'sheet',
      scrollLocked: true,
      scroll: closed.scroll,
    })
    const dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('checkbox', { name: 'Demo supplier 3' }).focus()
    await page.keyboard.press('Space')

    expect(await resizeFilterForm(page, demoForm, tablet)).toMatchObject({
      presentation: 'drawer',
      scrollLocked: true,
      focus: supplier3,
    })
    expect(await resizeFilterForm(page, demoForm, desktop)).toMatchObject({
      presentation: 'sidebar',
      scrollLocked: false,
      focus: supplier3,
    })
    expect(await resizeFilterForm(page, demoForm, tablet)).toMatchObject({
      presentation: 'closed',
      scrollLocked: false,
    })
  })

  test('close returns focus to the opener and keeps the scroll position', async ({ page }) => {
    await openGalleryAt(page, tablet)
    const closed = await readFilterFormState(page, demoForm)

    const drawer = await openFilterForm(page, demoForm)
    expect(drawer).toMatchObject({ presentation: 'drawer', scrollLocked: true })

    expect(await closeFilterForm(page, demoForm)).toEqual({
      presentation: 'closed',
      scrollLocked: false,
      scroll: closed.scroll,
      focus: { kind: 'button', label: 'Filters (1)' },
    })
  })

  test('a resize across a presentation change keeps the selections, the sort and the focus', async ({
    page,
  }) => {
    await openGalleryAt(page, phone)
    await openFilterForm(page, demoForm)
    const dialog = page.getByRole('dialog', { name: 'Filters' })
    await dialog.getByRole('combobox', { name: 'Sort' }).selectOption('Newest')
    await dialog.getByRole('checkbox', { name: 'Demo supplier 3' }).check()
    await dialog.getByRole('checkbox', { name: 'Demo supplier 3' }).focus()
    const readers = {
      checked: readCheckedValues(formScope),
      checkedCount: readCount(`${formScope} input:checked`),
      sort: readSelectValues(formScope),
      focus: readFocusedControl,
    }

    const sheetAndDrawer = await readStateAcrossResize(page, readers, {
      from: phone,
      across: tablet,
    })
    expect(sheetAndDrawer.before).toEqual({
      checked: ['Demo supplier 2', 'Demo supplier 3'],
      checkedCount: 2,
      sort: ['Newest'],
      focus: supplier3,
    })
    expect(sheetAndDrawer.across).toEqual(sheetAndDrawer.before)
    expect(sheetAndDrawer.back).toEqual(sheetAndDrawer.before)

    /**
     * From the sidebar back to 820 px the form is a closed dialog, so the
     * summary line is the state that a visitor sees in all three steps.
     */
    const drawerAndSidebar = await readStateAcrossResize(
      page,
      {
        summary: readText((current) => gallerySection(current, 'Dialog').getByText(/^Results:/)),
        opener: readText(demoForm.opener),
      },
      { from: tablet, across: desktop },
    )
    expect(drawerAndSidebar.before).toEqual({
      summary: 'Results: Demo supplier 2, Demo supplier 3; sorted by Newest.',
      opener: 'Filters (2)',
    })
    expect(drawerAndSidebar.across).toEqual({ ...drawerAndSidebar.before, opener: null })
    expect(drawerAndSidebar.back).toEqual(drawerAndSidebar.before)
  })
})
