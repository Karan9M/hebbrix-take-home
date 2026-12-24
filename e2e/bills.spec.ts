import { expect, test, type Page } from '@playwright/test'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

async function open(page: Page, id: string, modes = 'review') {
  await page.goto('/?mock=' + modes)
  await page.getByText(id, { exact: true }).click()
}

async function counts(page: Page, sent: number, failed: number) {
  await expect(page.locator('#mock-api-review')).toHaveText(
    `mock-api review: ${sent} saves sent, ${failed} failed on purpose, 0 sent twice`,
  )
}

async function clickTwice(page: Page, name: string) {
  await button(page, name).evaluate((button) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error('Expected a button')
    button.click()
    button.click()
  })
}

test('rapid approval locks all actions even after reopening', async ({ page }) => {
  await open(page, 'B-1003', 'slow,review')
  await clickTwice(page, 'Approve')
  await expect(button(page, 'Edit')).toBeDisabled()
  await expect(page.locator('.toast')).toHaveCount(0)
  await button(page, 'Close').click()
  await page.getByText('B-1003', { exact: true }).click()
  await expect(button(page, 'Reject')).toBeDisabled()
  await expect(page.getByRole('dialog').getByText('Approved', { exact: true })).toBeVisible({ timeout: 6500 })
  await expect(page.locator('.toast')).toHaveText(['Bill B-1003 approved.'])
  await counts(page, 1, 0)
})

test('retries repeated failures explicitly', async ({ page }) => {
  await open(page, 'B-1017')
  await button(page, 'Approve').click()
  for (let failed = 1; failed <= 3; failed++) {
    await counts(page, failed, failed)
    await expect(page.locator('.toast')).toHaveText(['Couldn’t approve bill B-1017.'])
    await clickTwice(page, 'Retry')
  }
  await expect(page.getByRole('dialog').getByText('Approved', { exact: true })).toBeVisible()
  await expect(page.locator('.toast')).toHaveText(['Bill B-1017 approved.'])
  await counts(page, 4, 3)
})

test('drawer steps through the opened queue and returns focus to the current bill', async ({ page }) => {
  await open(page, 'B-1004')
  await expect(button(page, 'Previous bill')).toBeDisabled()
  await button(page, 'Next bill').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Jayesh Rana')
  await button(page, 'Edit').click()
  await expect(button(page, 'Next bill')).toHaveCount(0)
  await button(page, 'Cancel').click()
  await button(page, 'Approve').click()
  await expect(dialog.getByText('Approved', { exact: true })).toBeVisible()
  await button(page, 'Next bill').click()
  await expect(dialog).toContainText('Bhavesh Chokshi')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Bhavesh Chokshi B-1007/ })).toBeFocused()
  await counts(page, 1, 0)
})

test('reject requires a reason and preserves it after failure', async ({ page }) => {
  await open(page, 'B-1009')
  await button(page, 'Reject').click()
  const reason = page.getByRole('textbox')
  await reason.fill('   ')
  await expect(button(page, 'Reject bill')).toBeDisabled()
  await counts(page, 0, 0)
  await reason.fill('Wrong injection')
  await button(page, 'Reject bill').click()
  await expect(button(page, 'Retry')).toBeVisible()
  await expect(button(page, 'Retry')).toBeFocused()
  await expect(reason).toHaveValue('Wrong injection')
  await expect(page.locator('.toast')).toHaveText(['Couldn’t reject bill B-1009.'])
  await expectClearOfControls(page)
  await button(page, 'Dismiss notification').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.toast')).toHaveCount(0)
  await expect(button(page, 'Retry')).toBeFocused()
  await expect(reason).toHaveValue('Wrong injection')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Could not save')
  await button(page, 'Retry').click()
  await expect(page.getByText('Wrong injection')).toBeVisible()
  await expect(page.locator('.toast')).toHaveText(['Bill B-1009 rejected.'])
  await counts(page, 2, 1)
})

for (const width of [320, 360]) {
  test(`mobile editor keeps the validated total and actions in view at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 })
    await page.goto('/')
    await page.getByText('B-1005', { exact: true }).click()
    await button(page, 'Edit').click()
    const footer = page.getByRole('dialog').locator('footer')
    const total = footer.locator('strong')
    const save = button(page, 'Save changes')
    await expect(total).toHaveText('₹4,200')
    await page.getByLabel('Qty').first().fill('2')
    await expect(total).toHaveText('₹5,000')
    await expect(total).toBeInViewport({ ratio: 1 })
    await page.getByLabel('Discount').fill('5001')
    await expect(total).toHaveText('—')
    await expect(save).toBeDisabled()
    await expect(footer.getByRole('alert')).toBeInViewport()
    await page.getByLabel('Discount').fill('100')
    await expect(total).toHaveText('₹4,900')
    await expect(save).toBeEnabled()
    await page.getByLabel('Qty').first().fill('12345678901')
    for (const control of [total, save, button(page, 'Cancel')]) {
      await expect(control).toBeInViewport({ ratio: 1 })
    }
    expect(await footer.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    const buttons = footer.getByRole('button')
    expect(await buttons.evaluateAll((nodes) => nodes.every((node) => node.clientHeight >= 44))).toBe(true)
  })
}

test('validates edits, retains the draft and saves without approval', async ({ page }) => {
  await open(page, 'B-1013')
  await button(page, 'Edit').click()
  await page.getByLabel('Discount').fill('501')
  await expect(button(page, 'Save changes')).toBeDisabled()
  await counts(page, 0, 0)
  await page.getByLabel('Discount').fill('50')
  await page.getByLabel('Qty').last().fill('3')
  await expect(page.getByText('Line total ₹750')).toBeVisible()
  await button(page, 'Save changes').click()
  await expect(button(page, 'Retry')).toBeVisible()
  await expect(page.getByLabel('Qty').last()).toHaveValue('3')
  await expect(page.locator('.toast')).toHaveText(['Couldn’t save changes to B-1013.'])
  await button(page, 'Retry').click()
  await expect(button(page, 'Approve')).toBeEnabled()
  await expect(page.locator('.toast')).toHaveText(['Changes saved. Approval still required.'])
  await expect(button(page, 'Edit')).toBeFocused()
  await expectClearOfControls(page)
  await expect(page.getByRole('dialog').getByText('₹700')).toBeVisible()
  await counts(page, 2, 1)
})

test('bulk review shows the exact warnings for each patient and none for safe bills', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.goto('/?mock=review')
  const bills = [
    ['B-1005', 'Jayesh Rana', ['High amount', 'Unconfirmed rule']],
    ['B-1012', 'Dinesh Rathod', ['Possible duplicate', 'Low confidence']],
    ['B-1010', 'Farida Kadri', ['Missing information']],
    ['B-1006', 'Pooja Dave', []],
  ] as const
  for (const [id] of bills) await page.getByLabel('Select ' + id).check()
  await button(page, 'Approve 4 bills').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('₹6,150')
  await expect(dialog).toContainText('3 bills need review')
  for (const [id, patient, flags] of bills) {
    const row = dialog.getByRole('listitem').filter({ hasText: id })
    await expect(row).toContainText(patient)
    await expect(row.locator('.flag')).toHaveText([...flags])
  }
  const list = dialog.getByRole('list')
  expect(await list.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await button(page, 'Cancel').click()
  await counts(page, 0, 0)
})

async function expectClearOfControls(page: Page) {
  const overlaps = await page.locator('.toast').evaluate((toast) => {
    const box = toast.getBoundingClientRect()
    const controls = document.querySelectorAll('.selection, footer, .bar, #mock-api-review, :focus-visible')
    return Array.from(controls)
      .filter((control) => {
        const rect = control.getBoundingClientRect()
        return (
          rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top
        )
      })
      .map((control) => control.outerHTML)
  })
  expect(overlaps).toEqual([])
}

for (const width of [1440, 320]) {
  test(`double-clicking bulk confirm keeps the drawer closed and reports one result per batch at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 320 ? 600 : 900 })
    await page.goto('/?mock=review')
    const toast = page.locator('.toast')
    await page.getByLabel('Select B-1004').check()
    await page.getByLabel('Select B-1006').check()
    await button(page, 'Approve 2 bills').click()
    await button(page, 'Confirm approval').dblclick({ delay: 65 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button(page, 'Retry failed (1)')).toBeVisible()
    await counts(page, 2, 1)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(toast).toHaveText(['Bulk approval · 1 approved, 1 failed.'])
    await expectClearOfControls(page)
    await clickTwice(page, 'Retry failed (1)')
    await expect(toast).toHaveCount(0)
    await expect(toast).toHaveText(['Retry · 1 approved, 0 failed.'])
    await counts(page, 3, 1)
    await button(page, 'Dismiss notification').click()
    await expect(toast).toHaveCount(0)
  })
}

test('mobile drawer reports only completed saves with reduced motion and automatic dismissal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await open(page, 'B-1003')
  const toast = page.locator('.toast')
  await clickTwice(page, 'Approve')
  await expect(toast).toHaveCount(0)
  await expect(toast).toHaveText(['Bill B-1003 approved.'])
  await expect(page.locator('.drawer [aria-live="polite"] .toast')).toBeVisible()
  await expect(toast).toHaveCSS('animation-name', 'none')
  await expectClearOfControls(page)
  await expect(toast).toHaveCount(0, { timeout: 6000 })
  await counts(page, 1, 0)
})

test('bulk cancellation, partial success and retry only the failed bill', async ({ page }) => {
  await page.goto('/?mock=review')
  await page.getByLabel('Select B-1004').check()
  await page.getByLabel('Select B-1006').check()
  await button(page, 'Approve 2 bills').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('₹2,750')
  await expect(dialog).toContainText('1 bill needs review')
  await button(page, 'Cancel').click()
  await counts(page, 0, 0)
  await expect(page.locator('.toast')).toHaveCount(0)
  await button(page, 'Approve 2 bills').click()
  await button(page, 'Confirm approval').click()
  await expect(page.getByLabel('Select B-1006')).toBeDisabled()
  await page.locator('.record').getByText('B-1004').click()
  await expect(button(page, 'Edit')).toBeDisabled()
  await button(page, 'Close').click()
  await expect(page.getByText('B-1006')).toHaveCount(0)
  await expect(page.getByLabel('Select B-1004')).toBeChecked()
  await counts(page, 2, 1)
  await button(page, 'Retry failed (1)').click()
  await expect(page.getByText('B-1004')).toHaveCount(0)
  await counts(page, 3, 1)
})

test('mobile duplicate inspection, keyboard dismissal and filtering', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await open(page, 'B-1012', '')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Possible duplicate')
  await expect(dialog).toContainText('B-1011')
  await expect(button(page, 'Approve')).toBeEnabled()
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Dinesh Rathod B-1012/ })).toBeFocused()
  await expect(page.locator('.record')).toHaveCount(17)
  await button(page, 'All').click()
  await expect(page.locator('.record')).toHaveCount(20)
  await page.getByRole('searchbox').fill('hetal')
  await expect(page.locator('.record')).toHaveCount(1)
  await expect(page.getByLabel('Select B-1001')).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('an individual failure cannot inflate a subsequent bulk selection', async ({ page }) => {
  await page.goto('/?mock=review')
  await page.getByLabel('Select B-1004').check()
  await page.getByText('B-1004', { exact: true }).click()
  await button(page, 'Approve').click()
  await expect(button(page, 'Retry')).toBeVisible()
  await button(page, 'Close').click()
  await page.getByLabel('Select B-1006').check()
  await expect(page.getByLabel('Select B-1004')).not.toBeChecked()
  await expect(page.getByText('1 selected')).toBeVisible()
  await button(page, 'Approve 1 bill').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('B-1006')
  await expect(dialog).not.toContainText('B-1004')
  await button(page, 'Confirm approval').click()
  await expect(page.locator('.record').getByText('B-1006')).toHaveCount(0)
  await counts(page, 2, 1)
})

test('empty list and combined slow retry modes', async ({ page }) => {
  await page.goto('/?mock=empty')
  await expect(page.getByText('No bills today.')).toBeVisible()
  await page.goto('/?mock=slow,load-error,review')
  await expect(page.getByText('Loading bills…')).toBeVisible()
  await expect(page.locator('.placeholder').first()).toBeVisible()
  await button(page, 'Retry').click()
  await expect(page.locator('.record')).toHaveCount(17, { timeout: 6500 })
  await counts(page, 0, 0)
})

test('edits can be discarded, and approved risk evidence survives until reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, 'B-1012')
  await button(page, 'Edit').click()
  await button(page, 'Add line').click()
  await expect(page.getByLabel('Description').last()).toBeFocused()
  await page.getByLabel('Description').last().fill('Extra')
  await button(page, 'Remove line Extra').click()
  await page.getByLabel('Qty').first().fill('0')
  await expect(button(page, 'Save changes')).toBeDisabled()
  await button(page, 'Cancel').click()
  await button(page, 'Keep editing').click()
  await expect(button(page, 'Cancel')).toBeFocused()
  await expect(page.getByLabel('Qty').first()).toHaveValue('0')
  await button(page, 'Cancel').click()
  await button(page, 'Discard changes').click()
  await expect(page.getByRole('dialog').locator('dd strong')).toHaveText('₹700')
  await counts(page, 0, 0)
  await button(page, 'Approve').click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText('Approved', { exact: true })).toBeVisible()
  await expect(drawer.getByText('Possible duplicate')).toBeVisible()
  await expect(button(page, 'Edit')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('B-1012')).toBeVisible()
  await counts(page, 0, 0)
})

test('tablet selection clears on search and excludes decided records', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 })
  await page.goto('/?mock=review')
  await button(page, 'All').click()
  await page.getByLabel('Select all eligible bills').check()
  await expect(button(page, 'Approve 17 bills')).toBeVisible()
  await expect(page.getByLabel('Select B-1001')).not.toBeChecked()
  await page.getByRole('searchbox').fill('B-1004')
  await expect(page.getByLabel('Select B-1004')).not.toBeChecked()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(820)
  await counts(page, 0, 0)
})

test('finishing the queue retries only outstanding failures and shows reviewed bills', async ({ page }) => {
  await page.goto('/?mock=review')
  await page.getByLabel('Select all eligible bills').check()
  await button(page, 'Approve 17 bills').click()
  await button(page, 'Confirm approval').click()
  await expect(button(page, 'Retry failed (4)')).toBeVisible()
  await counts(page, 17, 4)
  for (const [remaining, sent, failed] of [
    [4, 21, 5],
    [1, 22, 6],
    [1, 23, 6],
  ]) {
    await button(page, 'Retry failed (' + remaining + ')').click()
    await counts(page, sent, failed)
  }
  await expect(page.getByText('All bills reviewed for today.')).toBeVisible()
  await button(page, 'Show all bills').click()
  await expect(page.locator('.record .approved')).toHaveCount(20)
  await counts(page, 23, 6)
})
