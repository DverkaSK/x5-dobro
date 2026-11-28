import { expect, test } from '@playwright/test'
import { preparePlan } from './helpers'

test('после первого визита всё работает без интернета', async ({ page, context }) => {
  await page.goto('#/')
  // Ждём, пока service worker установится и закеширует файлы.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await preparePlan(page)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мой список')
  for (const [hash, title] of [
    ['#/catalog', 'Что приготовить'],
    ['#/dish/oladi', 'Оладьи'],
    ['#/shop', 'Проверили магазин?'],
    ['#/checkout', 'Касса'],
  ] as const) {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  }
  // Картинки товаров тоже из кеша.
  await page.goto('#/plan')
  const broken = await page.evaluate(
    () =>
      [...document.querySelectorAll('img')].filter((img) => img.complete && img.naturalWidth === 0)
        .length,
  )
  expect(broken).toBe(0)
})
