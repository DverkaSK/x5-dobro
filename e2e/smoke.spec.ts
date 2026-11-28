import { expect, test } from '@playwright/test'

const routes: [string, RegExp][] = [
  ['#/', /Ясная покупка/],
  ['#/catalog', /Что приготовить/],
  ['#/plan', /Мой список/],
  ['#/shop', /В магазине/],
  ['#/checkout', /Касса/],
  ['#/curator', /куратор/i],
  ['#/diary', /Дневник/],
  ['#/settings', /Настройки/],
  ['#/about', /О проекте/],
  ['#/nope', /Такой страницы нет/],
]

for (const [hash, title] of routes) {
  test(`маршрут ${hash} открывается`, async ({ page }) => {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  })
}
