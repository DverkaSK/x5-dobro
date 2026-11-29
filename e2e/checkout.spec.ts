import { expect, test } from '@playwright/test'
import { preparePlan, startShop } from './helpers'

async function toCheckout(page: import('@playwright/test').Page, chain = 'Пятёрочка') {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'], chain })
  await startShop(page)
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
}

test('«Пятёрочка»: шаги кассы и горячая линия', async ({ page }) => {
  await toCheckout(page)
  await expect(page.getByText('Заберите сертификат.')).toBeVisible()
  await page.getByRole('button', { name: 'Сертификат не приняли' }).click()
  await expect(page.getByTestId('hotline')).toHaveAttribute('href', 'tel:88005555505')
})

test('«Перекрёсток»: свой шаг и своя горячая линия', async ({ page }) => {
  await toCheckout(page, 'Перекрёсток')
  await expect(page.getByText('Сертификат останется у кассира.')).toBeVisible()
  await page.getByRole('button', { name: 'Сертификат не приняли' }).click()
  await expect(page.getByTestId('hotline')).toHaveAttribute('href', 'tel:88002009555')
})

test('карточка для кассира на весь экран', async ({ page }) => {
  await toCheckout(page)
  await page.getByRole('button', { name: 'Показать кассиру' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('продуктовым сертификатом фонда «Выручаем»')
  await expect(dialog).toContainText('можно тратить частями')
  await page.getByRole('button', { name: 'Закрыть' }).click()
  await expect(dialog).toHaveCount(0)
})

test('«Не хватает денег»: порядок, что отложить', async ({ page }) => {
  await toCheckout(page)
  await page.getByRole('button', { name: 'Не хватает денег' }).click()
  await expect(page.getByTestId('set-aside').locator('li')).not.toHaveCount(0)
})

test('после кассы — запись в дневник', async ({ page }) => {
  await toCheckout(page)
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page
    .getByRole('radiogroup', { name: 'Собрать корзину' })
    .getByRole('radio', { name: 'Сам' })
    .locator('xpath=ancestor::label[1]')
    .click()
  await page.getByRole('button', { name: 'Сохранить в дневник' }).click()
  await expect(page.getByRole('status')).toContainText('Записали в дневник')
  const diary = await page.evaluate(() => localStorage.getItem('yasnaya-pokupka:diary'))
  expect(JSON.parse(diary ?? '[]')).toHaveLength(1)
})
