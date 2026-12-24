import { expect, test, type Locator, type Page } from '@playwright/test'

function navigation(page: Page, name: string) {
  return page.getByRole('navigation').getByRole('button', { name })
}

const learned = 'What AI has learned'
const today = 'Today’s bills'

async function clickTwice(button: Locator) {
  await button.evaluate((node) => {
    if (!(node instanceof HTMLButtonElement)) throw new Error('Expected a button')
    node.click()
    node.click()
  })
}

async function expectSaves(page: Page, sent: number, failed: number) {
  await expect(page.locator('#mock-api-review')).toHaveText(
    `mock-api review: ${sent} saves sent, ${failed} failed on purpose, 0 sent twice`,
  )
}

test('rule retry survives navigation and keeps the original bill evidence after removal', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text())
  })
  await page.goto('/?mock=review')
  const drawer = page.getByRole('dialog')
  await page.getByText('B-1014').click()
  await expect(drawer).toContainText('Dressing is charged once')
  const summary = await drawer.locator('.notes > p').innerText()
  await page.keyboard.press('Escape')
  await navigation(page, learned).click()
  const rule = page.getByRole('article', { name: 'R-04' })
  await clickTwice(rule.getByRole('button', { name: 'Confirm' }))
  await expect(rule.getByRole('button', { name: 'Remove' })).toBeDisabled()
  await expect(rule.getByRole('alert')).toContainText('Confirmation failed')
  await expect(page.locator('.toast')).toHaveText(['Couldn’t confirm rule R-04.'])
  await expectSaves(page, 1, 1)
  await navigation(page, today).click()
  await navigation(page, learned).click()
  await clickTwice(rule.getByRole('button', { name: 'Retry' }))
  await expect(rule.getByText('Confirmed', { exact: true })).toBeVisible()
  await expect(page.locator('.toast')).toHaveText(['Rule R-04 confirmed.'])
  await expectSaves(page, 2, 1)
  await rule.getByRole('button', { name: 'Remove' }).click()
  await expect(drawer).toContainText('R-04')
  await drawer.getByRole('button', { name: 'Cancel' }).click()
  await expectSaves(page, 2, 1)
  await rule.getByRole('button', { name: 'Remove' }).click()
  await drawer.getByRole('button', { name: 'Remove rule' }).click()
  await expect(rule).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(4)
  await navigation(page, today).click()
  await page.getByText('B-1014').click()
  await expect(drawer.locator('.notes > p')).toHaveText(summary)
  await expect(drawer).toContainText('R-04 Rule unavailable or removed')
  await expect(drawer).toContainText('Unconfirmed rule')
  await expectSaves(page, 3, 1)
  expect(errors).toEqual([])
})

test('a slow rule save stays locked across screens while other records can save', async ({ page }) => {
  await page.goto('/?mock=slow,review')
  await navigation(page, learned).click()
  const rule = page.getByRole('article', { name: 'R-03' })
  await rule.getByRole('button', { name: 'Confirm' }).click()
  await navigation(page, today).click()
  await page.getByText('B-1003').click()
  await page.getByRole('button', { name: 'Approve', exact: true }).click()
  await page.keyboard.press('Escape')
  await navigation(page, learned).click()
  await expect(rule.getByRole('button', { name: 'Confirming…' })).toBeDisabled()
  await expect(rule.getByRole('button', { name: 'Remove' })).toBeDisabled()
  await expect(rule.getByText('Confirmed', { exact: true })).toBeVisible({ timeout: 6500 })
  await navigation(page, today).click()
  await expect(page.locator('.record').getByText('B-1003')).toHaveCount(0, { timeout: 6500 })
  await expectSaves(page, 2, 0)
})

test('failed removal keeps the rule, retry removes only it and the last removal shows empty state', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?mock=review')
  await navigation(page, learned).click()
  const cards = page.getByRole('article')
  const rule = page.getByRole('article', { name: 'R-04' })
  await rule.getByRole('button', { name: 'Remove' }).click()
  await page.getByRole('button', { name: 'Remove rule' }).click()
  await expect(rule.getByRole('alert')).toContainText('Removal failed')
  await expect(page.locator('.toast')).toHaveText(['Couldn’t remove rule R-04.'])
  await expect(cards).toHaveCount(5)
  await expectSaves(page, 1, 1)
  await clickTwice(rule.getByRole('button', { name: 'Retry' }))
  await expect(cards).toHaveCount(4)
  await expect(page.locator('.toast')).toHaveText(['Rule R-04 removed.'])
  await expect(rule).toHaveCount(0)
  for (let remaining = 4; remaining > 0; remaining--) {
    await cards.first().getByRole('button', { name: 'Remove' }).click()
    await page.getByRole('button', { name: 'Remove rule' }).click()
    await expect(cards).toHaveCount(remaining - 1)
  }
  await expect(page.getByText('No rules learned yet.')).toBeVisible()
  await expectSaves(page, 6, 1)
})

test('shows source evidence, filters and preserves queue state on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?mock=review')
  await page.getByRole('searchbox').fill('B-1004')
  await page.getByLabel('Select B-1004').check()
  await navigation(page, learned).click()
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(5)
  await expect(cards.first()).toHaveAccessibleName('R-03')
  const example = cards.first().getByText('B-0990', { exact: true })
  expect(await example.evaluate(node => node.getClientRects().length)).toBe(1)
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
  await expect(page).toHaveURL(/\?mock=review#learned$/)
})

test('reload and browser history restore the active screen and preserve mock modes', async ({ page }) => {
  await page.goto('/?mock=review')
  await navigation(page, learned).click()
  await page.reload()
  await expect(navigation(page, learned)).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('article')).toHaveCount(5)
  await navigation(page, today).click()
  await expect(page).toHaveURL(/\?mock=review#today$/)
  await page.goBack()
  await expect(navigation(page, learned)).toHaveAttribute('aria-current', 'page')
  await page.goForward()
  await expect(navigation(page, today)).toHaveAttribute('aria-current', 'page')
  await page.reload()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await expectSaves(page, 0, 0)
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
  await page.context().setOffline(true)
  await page.waitForFunction(() => !navigator.onLine)
  await page.context().setOffline(false)
  await page.waitForFunction(() => navigator.onLine)
  await navigation(page, learned).click()
  await expect(page.getByText('Loading rules…')).toBeVisible()
  await expect(page.locator('.skeleton .ruleCard').first()).toBeVisible()
  await expect(retry).toBeVisible()
  await navigation(page, today).click()
  await retry.click()
  await expect(page.getByText('B-1004')).toBeVisible()
  await navigation(page, learned).click()
  await retry.click()
  await expect(page.getByRole('article')).toHaveCount(5)
})
