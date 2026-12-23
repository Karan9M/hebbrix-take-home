import { expect, test, type Page } from '@playwright/test'

function navigation(page: Page, name: string) {
  return page.getByRole('navigation').getByRole('button', { name })
}

const learned = 'What AI has learned'
const today = 'Today’s bills'

test('shows source evidence, filters and preserves queue state on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?mock=review')
  await page.getByRole('searchbox').fill('B-1004')
  await page.getByLabel('Select B-1004').check()
  await navigation(page, learned).click()
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(5)
  await expect(cards.first()).toHaveAccessibleName('R-03')
  const dressing = page.getByRole('article', { name: 'R-04' })
  await expect(dressing).toContainText('62% confidence')
  await expect(dressing).toContainText('Front desk')
  await expect(dressing).toContainText('B-0975, B-0988')
  await page.getByRole('button', { name: 'Confirmed', exact: true }).click()
  await expect(cards).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await navigation(page, today).click()
  await expect(page.getByRole('searchbox')).toHaveValue('B-1004')
  await expect(page.getByLabel('Select B-1004')).toBeChecked()
  await navigation(page, learned).click()
  await expect(cards).toHaveCount(2)
  await expect(page).toHaveURL(/\?mock=review$/)
})

test('rules stay accessible on a day without bills', async ({ page }) => {
  await page.goto('/?mock=empty')
  await expect(page.getByText('No bills today.')).toBeVisible()
  await navigation(page, learned).click()
  await page.getByRole('button', { name: 'Suggested', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(3)
})

test('both lists wait for explicit retry after a load error', async ({ page }) => {
  await page.goto('/?mock=load-error')
  const retry = page.getByRole('button', { name: 'Retry' })
  await expect(retry).toBeVisible()
  await navigation(page, learned).click()
  await expect(page.getByText('Loading rules…')).toBeVisible()
  await expect(retry).toBeVisible()
  await navigation(page, today).click()
  await retry.click()
  await expect(page.getByText('B-1004')).toBeVisible()
  await navigation(page, learned).click()
  await retry.click()
  await expect(page.getByRole('article')).toHaveCount(5)
})
