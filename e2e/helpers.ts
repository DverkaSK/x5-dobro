import { expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/** Выбрать блюда через каталог и настроить сертификат. */
export async function preparePlan(
  page: Page,
  {
    dishes = ['otvarnaya-grechka', 'yaichnitsa-s-pomidorami-i-zelenyu'],
    chain = 'Пятёрочка',
    budget = '2 000 ₽',
  } = {},
) {
  for (const id of dishes) {
    await page.goto(`#/dish/${id}`)
    await page.getByRole('button', { name: 'Добавить в список' }).click()
    await expect(page.getByRole('link', { name: 'Перейти к списку' })).toBeVisible()
  }
  await page.goto('#/plan')
  const change = page.getByRole('button', { name: 'Изменить' })
  if (await change.isVisible()) await change.click()
  await page.getByRole('radio', { name: chain }).locator('xpath=ancestor::label[1]').click()
  await page.getByRole('radio', { name: budget }).locator('xpath=ancestor::label[1]').click()
}

export async function startShop(page: Page) {
  await page.goto('#/shop')
  const ok = page.getByRole('button', { name: 'Я уже в магазине' })
  await ok.or(page.locator('#item-name')).first().waitFor()
  if (await ok.isVisible()) await ok.click()
}

/** Проверка доступности WCAG 2.1 A и AA. */
export async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)
  expect(summary).toEqual([])
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}
