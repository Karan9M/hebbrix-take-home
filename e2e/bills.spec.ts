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
  await button(page, 'Approve').evaluate(button => {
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
