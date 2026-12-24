import { expect, test, type Locator } from '@playwright/test'

// Chrome returns opaque computed colors as rgb(r, g, b).
function luminance(rgb: string) {
  const [r, g, b] = rgb.slice(4, -1).split(',').map(value => {
    const channel = Number(value) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

async function checkEdge(control: Locator, focused = false) {
  const { border, inside, outside, outline } = await control.evaluate(node => {
    const style = getComputedStyle(node)
    let parent = node.parentElement
    while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') {
      parent = parent.parentElement
    }
    return {
      border: style.borderTopColor,
      inside: style.backgroundColor,
      outside: getComputedStyle(parent ?? document.documentElement).backgroundColor,
      outline: style.outlineColor,
    }
  })
  await expect(control).toHaveCSS('opacity', '1')
  await expect(control).toHaveCSS('border-top-width', '1px')
  function contrast(a: string, b: string) {
    const ratio = (luminance(a) + 0.05) / (luminance(b) + 0.05)
    expect(Math.max(ratio, 1 / ratio), a + ' against ' + b).toBeGreaterThanOrEqual(3)
  }
  contrast(border, outside)
  if (inside !== 'rgba(0, 0, 0, 0)') contrast(border, inside)
  if (focused) {
    await expect(control).toHaveCSS('outline-style', 'solid')
    contrast(outline, outside)
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`control edges and keyboard focus meet 3:1 contrast in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'All', exact: true }).click()
    await page.getByRole('searchbox').focus()
    await checkEdge(page.locator('.search'), true)
    await page.keyboard.press('Tab')
    await checkEdge(page.getByLabel('Select all eligible bills'), true)
    await page.keyboard.press('Tab')
    await checkEdge(page.locator('.record input:focus'), true)
    const disabled = page.getByLabel('Select B-1001')
    await expect(disabled).toBeDisabled()
    await checkEdge(disabled)

    await page.getByText('B-1005', { exact: true }).click()
    await page.getByRole('button', { name: 'Reject', exact: true }).click()
    await checkEdge(page.locator('textarea'), true)
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await checkEdge(page.getByLabel('Description').first(), true)
    await checkEdge(page.getByLabel('Qty').first())
    const discount = page.getByLabel('Discount')
    await checkEdge(discount)
    await discount.fill('50')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(discount).toBeDisabled()
    await checkEdge(discount)
  })
}
