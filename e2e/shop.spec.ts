import { expect, test } from '@playwright/test'
import { preparePlan, startShop } from './helpers'

test('магазин выбирают на карте: видно, где сертификат не примут', async ({ page }) => {
  // Подложку карты не грузим: тест не зависит от чужих серверов.
  await page.route(/tile.openstreetmap.org/, (r) => r.abort())
  await preparePlan(page)
  await page.goto('#/shop')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Где купить?')

  type Raw = [number, number, number, string, string, string, number]
  const rows: Raw[] = await page.evaluate(
    async () => (await (await fetch('./data/stores.json')).json()).stores,
  )
  const full = (r: Raw) => r[3] && r[4] && r[5]
  const blocked = rows.find((r) => r[6] === 1 && full(r))!
  const open = rows.find((r) => r[6] === 0 && full(r))!
  const search = page.getByRole('searchbox', { name: 'Город и улица' })

  await search.fill(`${blocked[5]} ${blocked[3]} ${blocked[4]}`)
  await search.press('Enter')
  await page.locator('.store-row', { hasText: 'временно не принимают' }).first().click()
  await expect(
    page.getByRole('button', { name: 'Сертификат временно не принимают', exact: true }),
  ).toBeDisabled()
  await expect(page.getByText('Выберите другой магазин')).toBeVisible()

  await search.fill(`${open[5]} ${open[3]} ${open[4]}`)
  await search.press('Enter')
  await page.locator('.store-row', { hasText: 'Сертификат принимают' }).first().click()
  await page.getByRole('button', { name: 'Иду в этот магазин' }).click()
  await expect(page.locator('#item-name')).toBeVisible()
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
