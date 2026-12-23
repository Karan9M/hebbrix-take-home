import { expect, test } from '@playwright/test'

test('recovers from the first load failure on explicit retry', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/?mock=load-error')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(/Sabarmati Family Clinic/)).toBeVisible()
  expect(errors).toEqual([])
})
