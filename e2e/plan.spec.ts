import { expect, test } from '@playwright/test'
import { preparePlan, expectAccessible } from './helpers'

const headline = (page: import('@playwright/test').Page) => page.locator('.money .headline')

test('выбор сети и номинала сохраняется и влияет на итог', async ({ page }) => {
  await preparePlan(page)
  await expect(headline(page)).toHaveText(/Хватает\. Останется/)
  const before = await headline(page).textContent()
  await page.getByRole('radio', { name: '5 000 ₽' }).locator('xpath=ancestor::label[1]').click()
  await expect(headline(page)).not.toHaveText(before ?? '')
  await page.reload()
  await expect(page.getByText('Пятёрочка, 5 000 ₽')).toBeVisible()
  await page.getByRole('button', { name: 'Изменить' }).click()
  await expect(page.getByRole('radio', { name: '5 000 ₽' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Пятёрочка' })).toBeChecked()
})

test('своя сумма и «не хватает»', async ({ page }) => {
  await preparePlan(page)
  await page
    .getByRole('radio', { name: 'Другая сумма' })
    .locator('xpath=ancestor::label[1]')
    .click()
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

test('добавление продукта: поиск, плитка с картинкой, «Готово»', async ({ page }) => {
  await preparePlan(page)
  await page.getByRole('button', { name: 'Добавить продукт' }).click()
  const sheet = page.getByRole('dialog', { name: 'Добавить продукт' })
  await expect(sheet).toBeVisible()
  // То, что уже в списке, помечено и не нажимается.
  await expect(sheet.getByText('В списке').first()).toBeVisible()
  await sheet.getByRole('searchbox', { name: 'Найти продукт' }).fill('чай')
  await sheet.getByRole('button', { name: /^Чай/ }).click()
  await expect(sheet.getByRole('button', { name: /^Чай.*Добавлено упаковок: \+1/ })).toBeVisible()
  await expect(
    page.getByRole('status').filter({ hasText: 'Добавили в список: Чай' }),
  ).toBeAttached()
  // Ничего не нашли — подсказка, что делать.
  await sheet.getByRole('searchbox', { name: 'Найти продукт' }).fill('абвгд')
  await expect(sheet.getByText('Такого продукта нет')).toBeVisible()
  await sheet.getByRole('button', { name: /^Готово/ }).click()
  await expect(sheet).toBeHidden()
  await expect(page.locator('.product-row .name', { hasText: /^Чай$/ })).toHaveCount(1)
  await expectAccessible(page)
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
  await page.getByRole('radio', { name: '2 похода' }).locator('xpath=ancestor::label[1]').click()
  await expect(page.getByRole('heading', { name: 'Поход 1' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Поход 2' })).toBeVisible()
  await expect(page.getByText(/Останется после похода/).first()).toBeVisible()
})

test('упрощённый режим без рублей', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/settings')
  await page.getByText('Не показывать суммы в рублях').click()
  await page.goto('#/plan')
  await expect(headline(page)).toHaveText('Денег хватает')
  await expect(page.locator('.money .numbers')).toHaveCount(0)
})

test('убрали все продукты блюда — блюдо больше не выбрано; выбрали снова — продукты вернулись', async ({
  page,
}) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  const removeButtons = page.getByRole('button', { name: /^Убрать: / })
  await expect(removeButtons).toHaveCount(3)
  while ((await removeButtons.count()) > 0) await removeButtons.first().click()
  await expect(page.getByText('Список пустой. Выберите блюда')).toBeVisible()

  await page.goto('#/dish/otvarnaya-grechka')
  await expect(page.getByRole('link', { name: 'Перейти к списку' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Добавить в список' }).click()
  await page.getByRole('link', { name: 'Перейти к списку' }).click()
  await expect(page.getByRole('button', { name: /^Убрать: / })).toHaveCount(3)
})

test('убрали продукт — «Вернуть» на несколько секунд, списка убранных нет', async ({ page }) => {
  await page.clock.install()
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  await page.getByRole('button', { name: 'Убрать: Соль' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Убрали: Соль' })).toBeVisible()
  await page.getByRole('button', { name: 'Вернуть', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Убрать: Соль' })).toBeVisible()

  await page.getByRole('button', { name: 'Убрать: Соль' }).click()
  await page.clock.runFor(9000)
  await expect(page.getByText('Убрали: Соль')).toHaveCount(0)
  // В списке — только то, что нужно купить.
  await expect(page.getByText(/Убрали из списка/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Убрать: / })).toHaveCount(2)
})

test('блюдо, из которого что-то убрали: «Перейти к списку» спрашивает, вернуть ли продукты', async ({
  page,
}) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  await page.getByRole('button', { name: 'Убрать: Соль' }).click()

  await page.goto('#/dish/otvarnaya-grechka')
  await page.getByRole('button', { name: 'Перейти к списку' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Вернуть продукты в список?' })
  await expect(dialog).toContainText('соль')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Перейти без них' }).click()
  await expect(page).toHaveURL(/#\/plan/)
  await expect(page.getByRole('button', { name: 'Убрать: Соль' })).toHaveCount(0)

  await page.goto('#/dish/otvarnaya-grechka')
  await page.getByRole('button', { name: 'Перейти к списку' }).click()
  await page.getByRole('button', { name: 'Вернуть и перейти' }).click()
  await expect(page).toHaveURL(/#\/plan/)
  await expect(page.getByRole('button', { name: 'Убрать: Соль' })).toBeVisible()

  // Ничего не убрано — переходим сразу, без вопроса.
  await page.goto('#/dish/otvarnaya-grechka')
  await page.getByRole('link', { name: 'Перейти к списку' }).click()
  await expect(page).toHaveURL(/#\/plan/)
})

test('убрали последний продукт блюда — «Вернуть» возвращает и блюдо', async ({ page }) => {
  await preparePlan(page, { dishes: ['otvarnaya-grechka'] })
  const removeButtons = page.getByRole('button', { name: /^Убрать: / })
  while ((await removeButtons.count()) > 0) await removeButtons.first().click()
  await page.getByRole('button', { name: 'Вернуть', exact: true }).click()
  await expect(removeButtons).toHaveCount(1)
})
