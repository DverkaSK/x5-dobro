import { expect, test } from '@playwright/test'
import { expectAccessible, expectNoHorizontalScroll } from './helpers'

test('тур для жюри: со страницы фонда — 6 шагов по настоящим экранам и обратно', async ({
  page,
}) => {
  await page.goto('#/fund')
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Посмотреть за 2 минуты' }).click()
  const titles = [
    'Блюдо',
    'Список под сертификат',
    'Где купить',
    'В магазине',
    'Касса',
    'Дневник для куратора',
  ]
  for (const [i, title] of titles.entries()) {
    const card = page.locator('.tour-card')
    await expect(card.getByRole('heading', { name: title })).toBeVisible()
    await expect(card).toContainText(`Шаг ${i + 1} из 6`)
    await expectNoHorizontalScroll(page)
    await card.getByRole('button', { name: i === titles.length - 1 ? 'Готово' : 'Дальше' }).click()
  }
  await expect(page).toHaveURL(/#\/fund/)
  await expect(page.locator('.tour-card')).toHaveCount(0)
})

test('тур можно закончить на любом шаге', async ({ page }) => {
  await page.goto('#/demo/tour')
  await page.getByRole('button', { name: 'Дальше' }).click()
  await page.getByRole('button', { name: 'Закончить тур' }).click()
  await expect(page).toHaveURL(/#\/fund/)
  await page.goto('#/plan')
  await expect(page.locator('.tour-card')).toHaveCount(0)
})

test('первый визит: приветствие в двух фразах, закрыли — больше не показывается', async ({
  page,
}) => {
  await page.goto('#/')
  const welcome = page.getByRole('region', { name: 'Ясная покупка' })
  await expect(welcome).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Понятно, начнём' }).click()
  await expect(welcome).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Понятно, начнём' })).toHaveCount(0)
})
