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
  await page
    .getByRole('radio', { name: 'Очень крупный' })
    .locator('xpath=ancestor::label[1]')
    .click()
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

test('тема выбирается вручную и сохраняется: светлая при тёмном телефоне', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('#/settings')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('radio', { name: 'Светлое' }).locator('xpath=ancestor::label[1]').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expectAccessible(page)
})

test('цели касания не меньше 48 px', async ({ page }) => {
  await preparePlan(page)
  const small = await page.evaluate(
    () =>
      [...document.querySelectorAll('button, a.btn, .chip, select, input')]
        // У радиокнопки и переключателя цель касания — вся подпись, а не скрытый input.
        .map((el) => (el.closest('label') ?? el).getBoundingClientRect())
        .filter((r) => r.width > 1 && r.height > 1 && (r.height < 48 || r.width < 48)).length,
  )
  expect(small).toBe(0)
})

test('тёмная тема (как в Telegram): доступность AA на ключевых экранах', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await preparePlan(page)
  for (const hash of ['#/', '#/catalog', '#/plan', '#/stores', '#/settings']) {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectAccessible(page)
  }
  await startShop(page)
  await expectAccessible(page)
})

test('тёмная тема: «Не хватает» и «ровно в сумму» читаются (AA)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await preparePlan(page, { budget: 'Другая сумма' })
  const amount = page.getByLabel('Сумма в рублях')
  await amount.fill('100')
  await expect(page.getByText(/^Не хватает/)).toBeVisible()
  await expectAccessible(page)
  await page.emulateMedia({ colorScheme: 'light' })
  await expectAccessible(page)
})
