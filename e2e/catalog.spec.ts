import { expect, test } from '@playwright/test'

test('фильтр «Просто» оставляет только простые блюда', async ({ page }) => {
  await page.goto('#/catalog')
  const cards = page.locator('.dish-card')
  const all = await cards.count()
  await page.getByRole('button', { name: 'Просто', exact: true }).click()
  const easy = await cards.count()
  expect(easy).toBeGreaterThan(0)
  expect(easy).toBeLessThan(all)
  for (const d of await cards.all()) await expect(d).toHaveAttribute('data-difficulty', 'easy')
})

test('блюда с духовкой скрываются и остаются скрытыми после перезагрузки', async ({ page }) => {
  await page.goto('#/catalog')
  await expect(page.getByText('Шарлотка с яблоками')).toBeVisible()
  await page.getByRole('button', { name: 'Нет духовки' }).click()
  await expect(page.getByText('Шарлотка с яблоками')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Нет духовки' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText('Шарлотка с яблоками')).toHaveCount(0)
})

test('блюдо: состав в упаковках, «есть дома», ссылка на «Ясные рецепты»', async ({ page }) => {
  await page.goto('#/dish/otvarnaya-grechka')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Гречка с маслом')
  await expect(page.getByText('1 × пачка 900 г')).toBeVisible()
  const link = page.getByRole('link', { name: 'Как готовить' })
  await expect(link).toHaveAttribute('href', 'https://prosto.food.ru/recipes/otvarnaya-grechka/')
  await page.getByRole('button', { name: 'Добавить в список' }).click()
  await page.getByRole('checkbox', { name: 'Есть дома' }).first().check()
  await page.goto('#/plan')
  await expect(page.locator('.product-row .name', { hasText: 'Гречка' })).toHaveCount(0)
})

test('у блюда без рецепта на prosto.food.ru нет кнопки «Как готовить»', async ({ page }) => {
  await page.goto('#/dish/grechka-s-tushenkoy')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Гречка с тушёнкой')
  await expect(page.getByRole('link', { name: 'Как готовить' })).toHaveCount(0)
})

test('два блюда с яйцами — одна строка в списке', async ({ page }) => {
  for (const id of ['yaichnitsa-s-pomidorami-i-zelenyu', 'oladi']) {
    await page.goto(`#/dish/${id}`)
    await page.getByRole('button', { name: 'Добавить в список' }).click()
  }
  await page.goto('#/plan')
  await expect(page.locator('.product-row .name', { hasText: /^Яйца$/ })).toHaveCount(1)
})
