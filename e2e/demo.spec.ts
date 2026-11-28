import { expect, test } from '@playwright/test'
import { expectAccessible } from './helpers'

const cases: [string, RegExp][] = [
  ['#/demo', /^Мой список$/],
  ['#/demo/plan', /^Мой список$/],
  ['#/demo/shop', /^В магазине$/],
  ['#/demo/checkout', /^Касса$/],
  ['#/demo/curator', /^Режим куратора$/],
  ['#/demo/report', /^Дневник$/],
]

for (const [hash, title] of cases) {
  test(`демо-ссылка ${hash}`, async ({ page }) => {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  })
}

test('демо: список готов, деньги посчитаны, отчёт показывает рост', async ({ page }) => {
  await page.goto('#/demo')
  await expect(page.locator('.money .headline')).toHaveText(/Хватает/)
  await expect(page.getByText('Нижегородская область')).toBeVisible()
  await page.getByRole('button', { name: 'Изменить' }).click()
  await expect(page.getByLabel('Регион')).toHaveValue('22000000000')
  await page.goto('#/demo/report')
  await expect(page.getByTestId('report')).toContainText('Походов в магазин: 5')
})

test('страница для фонда и «О проекте»', async ({ page }) => {
  await page.goto('#/fund')
  await expect(
    page.getByText('«Что я сегодня буду есть и что для этого куплю?»', { exact: false }),
  ).toBeVisible()
  await expectAccessible(page)
  await page.goto('#/about')
  await expect(page.getByText('Это неофициальный проект.', { exact: false })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Для фонда и НКО' })).toBeVisible()
})
