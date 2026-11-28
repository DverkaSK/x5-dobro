import { expect, test } from '@playwright/test'
import { expectAccessible, expectNoHorizontalScroll, preparePlan, startShop } from './helpers'

test.describe('доступность WCAG 2.1 AA', () => {
  test('главная, каталог, блюдо, настройки', async ({ page }) => {
    for (const hash of ['#/', '#/catalog', '#/dish/otvarnaya-grechka', '#/settings', '#/about']) {
      await page.goto(hash)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expectAccessible(page)
    }
  })

  test('список, магазин, касса, карточка кассира', async ({ page }) => {
    await preparePlan(page)
    await expectAccessible(page)
    await startShop(page)
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Не нашёл' }).click()
    await expectAccessible(page)
    await page.goto('#/checkout')
    await page.getByRole('button', { name: 'Сертификат не приняли' }).click()
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Показать кассиру' }).click()
    await expectAccessible(page)
  })
})

test('очень крупный шрифт без горизонтальной прокрутки', async ({ page }) => {
  await page.goto('#/settings')
  await page.getByRole('radio', { name: 'Очень крупный' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-font', 'xlarge')
  await preparePlan(page)
  await expectNoHorizontalScroll(page)
  await startShop(page)
  await expectNoHorizontalScroll(page)
  await page.goto('#/catalog')
  await expectNoHorizontalScroll(page)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-font', 'xlarge')
})

test('цели касания не меньше 48 px', async ({ page }) => {
  await preparePlan(page)
  const small = await page.evaluate(
    () =>
      [...document.querySelectorAll('button, a.btn, .chip, select, input')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && (r.height < 48 || r.width < 48)).length,
  )
  expect(small).toBe(0)
})
