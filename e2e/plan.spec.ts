import { expect, test } from '@playwright/test'
import { preparePlan } from './helpers'

const headline = (page: import('@playwright/test').Page) => page.locator('.money .headline')

test('выбор сети и номинала сохраняется и влияет на итог', async ({ page }) => {
  await preparePlan(page)
  await expect(headline(page)).toHaveText(/Хватает\. Останется/)
  const before = await headline(page).textContent()
  await page.getByRole('radio', { name: '5 000 ₽' }).click()
  await expect(headline(page)).not.toHaveText(before ?? '')
  await page.reload()
  await expect(page.getByText('Пятёрочка, 5 000 ₽')).toBeVisible()
  await page.getByRole('button', { name: 'Изменить' }).click()
  await expect(page.getByRole('radio', { name: '5 000 ₽' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: 'Пятёрочка' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
})

test('своя сумма и «не хватает»', async ({ page }) => {
  await preparePlan(page)
  await page.getByRole('radio', { name: 'Другая сумма' }).click()
  await page.getByLabel('Сумма в рублях').fill('100')
  await expect(headline(page)).toHaveText(/Не хватает/)
  await expect(page.getByText('Уберите или замените эти товары:')).toBeVisible()
})

test('смена региона пересчитывает цены', async ({ page }) => {
  await preparePlan(page)
  const total = page.locator('.money .numbers span').first()
  const rf = await total.textContent()
  await page.getByLabel('Регион').selectOption({ label: 'Москва' })
  await expect(total).not.toHaveText(rf ?? '')
})

test('пометка «Цены примерные» с источником и месяцем', async ({ page }) => {
  await preparePlan(page)
  await expect(page.getByText(/Цены примерные\. Источник: Росстат.*\d{4}/)).toBeVisible()
})

test('добавление товара из каталога', async ({ page }) => {
  await preparePlan(page)
  await page.getByTestId('add-product').selectOption({ label: 'Чай, 25 пакетиков' })
  await page.getByRole('button', { name: 'Добавить', exact: true }).click()
  await expect(page.locator('.product-row .name', { hasText: /^Чай$/ })).toHaveCount(1)
})

test('«Перекрёсток»: подсказка потратить остаток', async ({ page }) => {
  await preparePlan(page, {
    dishes: ['otvarnaya-grechka'],
    chain: 'Перекрёсток',
    budget: '5 000 ₽',
  })
  await expect(page.getByTestId('perek-hint')).toContainText('тратится за один раз')
  await expect(page.getByText('Сколько раз идти в магазин')).toHaveCount(0)
})

test('«Пятёрочка»: деление на два похода', async ({ page }) => {
  await preparePlan(page, { budget: '5 000 ₽' })
  await page.getByRole('radio', { name: 'Походов: 2' }).click()
  await expect(page.getByRole('heading', { name: 'Поход 1' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Поход 2' })).toBeVisible()
  await expect(page.getByText(/Останется после похода/).first()).toBeVisible()
})

test('упрощённый режим без рублей', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/settings')
  await page.getByLabel('Не показывать суммы в рублях').check()
  await page.goto('#/plan')
  await expect(headline(page)).toHaveText('Денег хватает')
  await expect(page.locator('.money .numbers')).toHaveCount(0)
})
