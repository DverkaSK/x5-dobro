import { expect, test } from '@playwright/test'
import { preparePlan, startShop } from './helpers'

test('напоминание проверить магазин со ссылкой на список исключений', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/shop')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Проверили магазин?')
  await expect(page.getByRole('link', { name: 'Открыть список магазинов' })).toHaveAttribute(
    'href',
    /certificate_restrictions/,
  )
})

test('проход по списку до конца и переход к кассе', async ({ page }) => {
  await preparePlan(page)
  await startShop(page)
  const step = page.locator('.aisle-sign .step')
  const total = Number((await step.textContent())?.match(/из (\d+)/)?.[1])
  expect(total).toBeGreaterThan(3)
  for (let i = 1; i <= total; i++) {
    await expect(step).toHaveText(`${i} из ${total}`)
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё собрали!')
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Касса')
})

test('замена товара, если не нашёл', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  await startShop(page)
  // Идём до гречки.
  while (!(await page.locator('#item-name').textContent())?.includes('Гречка')) {
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  await page.getByRole('button', { name: 'Не нашёл' }).click()
  const subs = page.getByTestId('subs')
  await expect(subs.getByText('Рис')).toBeVisible()
  await subs.getByRole('button', { name: 'Возьму это' }).first().click()
  await page
    .getByRole('button', { name: 'Весь список' })
    .click()
    .catch(() => {})
  await page.goto('#/plan')
  await expect(page.getByText('Вместо: Гречка')).toBeVisible()
})

test('перезагрузка посреди похода не сбрасывает отметки', async ({ page }) => {
  await preparePlan(page)
  await startShop(page)
  const step = page.locator('.aisle-sign .step')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Взял' }).click()
  await expect(step).toHaveText(/^4 из/)
  await page.reload()
  await expect(step).toHaveText(/^4 из/)
  await expect(page.locator('.progress-dots li.done')).toHaveCount(3)
})

test('порядок: охлаждённое после полки', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka', 'kartofelnoe-pyure'] })
  await startShop(page)
  const names: string[] = []
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    names.push((await page.locator('#item-name').textContent()) ?? '')
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  expect(names.indexOf('Гречка')).toBeLessThan(names.indexOf('Сливочное масло'))
  expect(names.indexOf('Картофель')).toBe(0)
})
