import { expect, test } from '@playwright/test'
import { preparePlan, startShop } from './helpers'

async function takeAll(page: import('@playwright/test').Page) {
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    await page.getByRole('button', { name: 'Взял' }).click()
  }
}

test('«Пятёрочка»: два похода подряд, касса после каждого', async ({ page }) => {
  await preparePlan(page, {
    dishes: ['grechka-s-tushenkoy', 'yaichnitsa-s-pomidorami-i-zelenyu', 'oladi'],
    budget: '5 000 ₽',
  })
  await page.getByRole('radio', { name: '2 похода' }).locator('xpath=ancestor::label[1]').click()
  await startShop(page)
  await expect(page.getByText('Поход 1 из 2')).toBeVisible()
  await takeAll(page)
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page.getByRole('button', { name: 'Не сейчас' }).click()
  await page.getByRole('button', { name: 'Поход 2' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('В магазине')
  await expect(page.getByText('Поход 2 из 2')).toBeVisible()
  // Во втором походе — скоропортящееся, в первом его не было.
  const names: string[] = []
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    names.push((await page.locator('#item-name').textContent()) ?? '')
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  expect(names).toContain('Яйца')
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page.getByRole('button', { name: 'Не сейчас' }).click()
  await expect(page.getByRole('link', { name: 'На главную' })).toBeVisible()
})

test('пропуск товара и возврат к предыдущему', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  await startShop(page)
  const step = page.locator('.aisle-sign .step')
  await page.getByRole('button', { name: 'Не нашёл' }).click()
  await page.getByRole('button', { name: 'Пропустить товар' }).click()
  await expect(step).toHaveText(/^2 из/)
  await page.getByRole('button', { name: 'Предыдущий' }).click()
  await expect(step).toHaveText(/^1 из/)
  await page.getByRole('button', { name: 'Взял' }).click()
  await expect(step).toHaveText(/^2 из/)
  await takeAll(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё собрали!')
  await expect(page.getByText('Пропустили: 0')).toBeVisible()
})

test('изменение списка после начала похода не ломает экран магазина', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka', 'kartofelnoe-pyure'] })
  await startShop(page)
  await page.getByRole('button', { name: 'Взял' }).click()
  await page.goto('#/plan')
  await page.getByRole('button', { name: /Убрать: Картофель/ }).click()
  await page.goto('#/shop')
  await expect(page.locator('#item-name')).toBeVisible()
  await takeAll(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё собрали!')
})

test('открытие плана куратора поверх своего — заменяет и сбрасывает поход', async ({ page }) => {
  await page.goto('#/demo/curator')
  const link = await page.locator('#plan-link').inputValue()
  await preparePlan(page, { dishes: ['kotlety'] })
  await startShop(page)
  await page.getByRole('button', { name: 'Взял' }).click()
  await page.goto(link)
  await page.getByRole('button', { name: 'Я в магазине' }).click()
  await expect(page.locator('.progress-dots li.done')).toHaveCount(0)
})

test('после покупки новый поход начинается с чистого листа', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  await startShop(page)
  await takeAll(page)
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page.getByRole('button', { name: 'Не сейчас' }).click()
  // Через неделю — снова гречка.
  await page.goto('#/shop')
  await page.getByRole('button', { name: 'Я уже в магазине' }).click()
  await expect(page.locator('.aisle-sign .step')).toHaveText(/^1 из/)
  await expect(page.locator('.progress-dots li.done')).toHaveCount(0)
})
