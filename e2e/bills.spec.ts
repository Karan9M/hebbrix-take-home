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

test('rapid approval locks all actions even after reopening', async ({ page }) => {
  await open(page, 'B-1003', 'slow,review')
  await button(page, 'Approve').evaluate((button) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error('Expected a button')
    button.click()
    button.click()
  })
  await expect(button(page, 'Edit')).toBeDisabled()
  await button(page, 'Close').click()
  await page.getByText('B-1003').click()
  await expect(button(page, 'Reject')).toBeDisabled()
  await expect(page.getByRole('dialog').getByText('Approved')).toBeVisible({ timeout: 6500 })
  await counts(page, 1, 0)
})

test('retries repeated failures explicitly', async ({ page }) => {
  await open(page, 'B-1017')
  await button(page, 'Approve').click()
  for (let failed = 1; failed <= 3; failed++) {
    await counts(page, failed, failed)
    await button(page, 'Retry').click()
  }
  await expect(page.getByRole('dialog').getByText('Approved')).toBeVisible()
  await counts(page, 4, 3)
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
  await expect(reason).toHaveValue('Wrong injection')
  await button(page, 'Retry').click()
  await expect(page.getByText('Wrong injection')).toBeVisible()
  await counts(page, 2, 1)
})

test('validates edits, retains the draft and saves without approval', async ({ page }) => {
  await open(page, 'B-1013')
  await button(page, 'Edit').click()
  await page.getByLabel('Discount').fill('501')
  await expect(button(page, 'Save changes')).toBeDisabled()
  await counts(page, 0, 0)
  await page.getByLabel('Discount').fill('50')
  await page.getByLabel('Qty').last().fill('3')
  await button(page, 'Save changes').click()
  await expect(button(page, 'Retry')).toBeVisible()
  await expect(page.getByLabel('Qty').last()).toHaveValue('3')
  await button(page, 'Retry').click()
  await expect(button(page, 'Approve')).toBeEnabled()
  await expect(page.getByRole('dialog').getByText('₹700')).toBeVisible()
  await counts(page, 2, 1)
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
  await button(page, 'Approve 2 bills').click()
  await button(page, 'Confirm approval').click()
  await expect(page.getByLabel('Select B-1006')).toBeDisabled()
  await page.getByText('B-1004').click()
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
  await page.getByLabel('Description').last().fill('Extra')
  await button(page, 'Remove line Extra').click()
  await page.getByLabel('Qty').first().fill('0')
  await expect(button(page, 'Save changes')).toBeDisabled()
  page.once('dialog', (prompt) => prompt.accept())
  await button(page, 'Cancel').click()
  await expect(page.getByRole('dialog').locator('dd strong')).toHaveText('₹700')
  await counts(page, 0, 0)
  await button(page, 'Approve').click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText('Approved')).toBeVisible()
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
