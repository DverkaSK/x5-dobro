/**
 * Сценарии глазами пользователя: каждый тест — история одного человека от начала до результата.
 * Идут на телефоне 320 px, планшете 768 px и компьютере 1280 px (playwright.config.ts).
 */
import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, expectNoHorizontalScroll, preparePlan } from './helpers'

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024

/** Подложку карты не грузим: сценарии не зависят от чужих серверов. */
test.beforeEach(async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort())
})

type Raw = [number, number, number, string, string, string, number]
async function storeRows(page: Page): Promise<Raw[]> {
  return page.evaluate(async () => (await (await fetch('./data/stores.json')).json()).stores)
}

async function searchStore(page: Page, query: string) {
  const search = page.getByRole('searchbox', { name: 'Город и улица' })
  await search.fill(query)
  await search.press('Enter')
}

test('новичок: с главной по кнопке выбирает блюдо, и путь двигается дальше', async ({ page }) => {
  await page.goto('#/')
  const route = page.getByRole('list', { name: 'Ваш путь до кассы' })
  await expect(route.locator('[aria-current="step"]')).toContainText('Блюда')
  await page.getByRole('link', { name: 'Выбрать блюда' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Что приготовить')
  await page.getByRole('button', { name: 'Добавить в список: Оладьи' }).click()
  await expect(page.getByRole('button', { name: 'Убрать из списка: Оладьи' })).toBeVisible()
  await page.goto('#/')
  await expect(route.locator('[aria-current="step"]')).toContainText('Список покупок')
  await expect(route).toContainText('Выбрано блюд: 1')
})

test('полный путь: блюда → сертификат → магазин на карте → по отделам → касса → дневник', async ({
  page,
}) => {
  await preparePlan(page)
  await expect(page.locator('.money .headline')).toHaveText(/Хватает/)
  await page.locator('.store-pick').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Где купить?')

  const rows = await storeRows(page)
  const open = rows.find((r) => r[6] === 0 && r[3] && r[4] && r[5])!
  await searchStore(page, `${open[5]} ${open[3]} ${open[4]}`)
  await page.locator('.store-row', { hasText: 'Сертификат принимают' }).first().click()
  await page.getByRole('button', { name: 'Иду в этот магазин' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мой список')
  await expect(page.locator('.store-pick')).toContainText(open[3])

  await page.getByRole('link', { name: 'Я в магазине' }).click()
  // Магазин уже выбран — подтверждаем одним нажатием.
  await expect(page.getByText('Ваш магазин')).toBeVisible()
  await page.getByRole('button', { name: 'Иду в этот магазин' }).click()
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Всё собрали!')
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await page.getByRole('button', { name: 'Показать кассиру' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Закрыть' }).click()
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page
    .getByRole('radiogroup')
    .first()
    .getByRole('radio', { name: 'Сам' })
    .locator('xpath=ancestor::label[1]')
    .click()
  await page.getByRole('button', { name: 'Сохранить в дневник' }).click()
  await expect(page.getByRole('status')).toBeVisible()
  await page.getByRole('link', { name: 'На главную' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ясная покупка')
})

test('денег не хватает: приложение говорит, сколько, и что убрать', async ({ page }) => {
  await preparePlan(page, { budget: 'Другая сумма' })
  await page.getByRole('spinbutton').fill('300')
  await expect(page.locator('.money .headline')).toHaveText(/Не хватает/)
  await expect(page.getByText('Уберите или замените эти товары:')).toBeVisible()
  await page.getByRole('spinbutton').fill('3000')
  await expect(page.locator('.money .headline')).toHaveText(/Хватает/)
})

test('продукт есть дома — он не попадает в список', async ({ page }) => {
  await page.goto('#/dish/otvarnaya-grechka')
  const row = page.locator('.product-row', { hasText: 'Гречка' })
  await row.getByText('Есть дома').click()
  await page.getByRole('button', { name: 'Добавить в список' }).click()
  await page.getByRole('link', { name: 'Перейти к списку' }).click()
  await expect(page.locator('.product-row .name', { hasText: /^Гречка$/ })).toHaveCount(0)
})

test('магазин из списка X5 нельзя выбрать, а адрес без карты всё равно предупреждает', async ({
  page,
}) => {
  await page.goto('#/stores')
  const rows = await storeRows(page)
  const blocked = rows.find((r) => r[6] === 1 && r[3] && r[4] && r[5])!
  await searchStore(page, `${blocked[5]} ${blocked[3]} ${blocked[4]}`)
  await page.locator('.store-row', { hasText: 'временно не принимают' }).first().click()
  await expect(
    page.getByRole('button', { name: 'Сертификат временно не принимают', exact: true }),
  ).toBeDisabled()

  const elsewhere: string[] = await page.evaluate(
    async () => (await (await fetch('./data/stores.json')).json()).blockedElsewhere,
  )
  const parts = elsewhere[0]!.split(', ')
  const town = parts[1]!.replace(/^\S+\s/, '')
  const street = parts[2]!.replace(/^\S+\s/, '')
  await searchStore(page, `${town} ${street}`)
  await expect(page.getByText('По списку X5 здесь сертификат временно не принимают')).toBeVisible()
})

test('поиск без результатов подсказывает, как написать', async ({ page }) => {
  await page.goto('#/stores')
  await searchStore(page, 'Несуществующийгород Улица')
  await expect(page.getByText('Магазин не нашёлся')).toBeVisible()
})

test('фильтр «Нет плиты» убирает блюда, которым нужна плита, и возвращает их', async ({ page }) => {
  await page.goto('#/catalog')
  const count = page.locator('.result-count')
  const before = await count.textContent()
  await page.getByRole('button', { name: 'Нет плиты' }).click()
  await expect(count).not.toHaveText(before ?? '')
  await expect(page.locator('.dish-card', { hasText: 'Гречка с маслом' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Нет плиты' }).click()
  await expect(count).toHaveText(before ?? '')
})

test('режим без рублей: только «хватает / не хватает»', async ({ page }) => {
  await page.goto('#/settings')
  await page.getByText('Не показывать суммы в рублях').click()
  await preparePlan(page)
  await expect(page.locator('.money .headline')).toHaveText('Денег хватает')
  await expect(page.locator('.money .numbers')).toHaveCount(0)
  await expect(page.locator('.product-row .price')).toHaveCount(0)
})

test('пустой список ведёт к выбору блюд', async ({ page }) => {
  await page.goto('#/plan')
  await expect(page.getByText('Список пустой')).toBeVisible()
  await page.getByRole('link', { name: 'Выбрать блюда' }).last().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Что приготовить')
})

test('в магазине не нашёл товар — берёт замену, и поход идёт дальше', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/shop')
  await page.getByRole('button', { name: 'Я уже в магазине' }).click()
  const step = page.locator('.aisle-sign .step')
  await expect(step).toHaveText(/^1 из/)
  await page.getByRole('button', { name: 'Не нашёл' }).click()
  const take = page.getByRole('button', { name: 'Возьму это' }).first()
  if (await take.count()) await take.click()
  else await page.getByRole('button', { name: 'Пропустить товар' }).click()
  await expect(step).toHaveText(/^2 из/)
})

test('выбранный магазин виден в списке и на главной', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/stores')
  const rows = await storeRows(page)
  const open = rows.find((r) => r[6] === 0 && r[3] && r[4] && r[5])!
  await searchStore(page, `${open[5]} ${open[3]} ${open[4]}`)
  await page.locator('.store-row', { hasText: 'Сертификат принимают' }).first().click()
  await page.getByRole('button', { name: 'Иду в этот магазин' }).click()
  await page.goto('#/')
  await expect(page.getByRole('list', { name: 'Ваш путь до кассы' })).toContainText(open[3])
})

test('навигация: на компьютере боковая панель, на телефоне нижние вкладки', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/')
  const nav = isDesktop(page)
    ? page.getByRole('navigation', { name: 'Все разделы' })
    : page.getByRole('navigation', { name: 'Разделы' })
  await expect(nav).toBeVisible()
  await nav.getByRole('link', { name: /Блюда/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Что приготовить')
  await expect(nav.getByRole('link', { name: /Блюда/ })).toHaveAttribute('aria-current', 'page')
  await nav.getByRole('link', { name: /Список/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мой список')
  if (isDesktop(page)) {
    await nav.getByRole('link', { name: 'Где купить' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Где купить?')
    await nav.getByRole('link', { name: 'Настройки' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Настройки')
  }
})

test('ключевые экраны без горизонтальной прокрутки и с доступностью AA', async ({ page }) => {
  await preparePlan(page)
  for (const hash of [
    '#/',
    '#/catalog',
    '#/dish/plov-v-multivarke',
    '#/plan',
    '#/stores',
    '#/curator',
  ]) {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoHorizontalScroll(page)
  }
  await page.goto('#/')
  await expectAccessible(page)
  await page.goto('#/stores')
  await expectAccessible(page)
})

test('плитки на главной ведут в свои разделы', async ({ page }) => {
  await page.goto('#/')
  for (const [name, title] of [
    ['Где купить', 'Где купить?'],
    ['Я куратор', 'Режим куратора'],
    ['Дневник', 'Дневник'],
    ['О проекте', 'О проекте'],
  ] as const) {
    await page.locator('.quick-tile', { hasText: name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await page.goto('#/')
  }
})

test('очистил список по ошибке — вернул одним нажатием', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/settings')
  await page.getByRole('button', { name: 'Очистить список' }).click()
  await expect(page.getByText('Список очищен.')).toBeVisible()
  await page.getByRole('button', { name: 'Вернуть список' }).click()
  await page.goto('#/plan')
  await expect(page.locator('.money .headline')).toHaveText(/Хватает/)
})

test('клавиатура: выбор сети стрелками и подсказка у кнопки настроек', async ({ page }) => {
  await page.goto('#/plan')
  const five = page.getByRole('radio', { name: 'Пятёрочка' })
  await five.focus()
  await page.keyboard.press('Space')
  await expect(five).toBeChecked()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Перекрёсток' })).toBeChecked()
  if (!isDesktop(page)) {
    await page.getByRole('link', { name: 'Настройки' }).first().focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('tooltip')).toHaveText('Настройки')
  }
})

test('свой магазин: поставил мясо первым — в магазине маршрут начинается с мяса', async ({
  page,
}) => {
  // В котлетах есть фарш — отдел «Мясо, курица и рыба».
  await preparePlan(page, { dishes: ['kotlety', 'yaichnitsa-s-pomidorami-i-zelenyu'] })
  await page.goto('#/settings')
  const up = page.getByRole('button', { name: 'Поднять выше: Мясо, курица и рыба' })
  // Кнопками: семь раз вверх — отдел встаёт первым, фокус остаётся на кнопке.
  for (let i = 0; i < 7; i++) await up.click()
  const rows = page.getByRole('row')
  await expect(rows.first()).toHaveAccessibleName('Мясо, курица и рыба')
  // Перетаскивание с клавиатуры (React Aria): «Консервы» — на место после первого.
  await page.getByRole('button', { name: 'Перетащить: Консервы' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(rows.nth(1)).not.toHaveAccessibleName('Хлеб')
  await page.goto('#/shop')
  const ok = page.getByRole('button', { name: 'Я уже в магазине' })
  await ok.or(page.locator('#item-name')).first().waitFor()
  if (await ok.isVisible()) await ok.click()
  await expect(page.locator('.aisle-sign')).toContainText('Мясо, курица и рыба')
  // Вернуть как было — снова с овощей.
  await page.goto('#/settings')
  await page.getByRole('button', { name: 'Вернуть обычный порядок' }).click()
  await expect(rows.first()).toHaveAccessibleName('Овощи и фрукты')
})

test('два похода: переложил гречку во второй поход — через меню и перетаскиванием', async ({
  page,
}) => {
  await preparePlan(page, { dishes: ['grechka-s-tushenkoy', 'yaichnitsa-s-pomidorami-i-zelenyu'] })
  await page.getByRole('radio', { name: '2 похода' }).locator('xpath=ancestor::label[1]').click()
  // Дерево свёрнуто: список уже разложен по походам сам.
  const tree = page.getByRole('treegrid', { name: 'Продукты по походам' })
  await expect(tree).toBeHidden()
  await page.getByRole('button', { name: 'Разложить продукты самому' }).click()
  await expect(tree).toBeVisible()
  const rowsOf = async () =>
    tree
      .getByRole('row')
      .evaluateAll((rows) =>
        rows.map((r) => `${r.getAttribute('aria-level')}:${r.getAttribute('aria-label')}`),
      )
  const tripOf = async (name: string) => {
    const rows = await rowsOf()
    const i = rows.indexOf(`2:${name}`)
    return rows
      .slice(0, i)
      .filter((r) => r.startsWith('1:'))
      .at(-1)
  }
  // Меню: «Гречка» → «В поход N».
  const before = await tripOf('Гречка')
  await tree.getByRole('button', { name: 'Перенести в другой поход: Гречка' }).click()
  const target = before === '1:Поход 1' ? 'В поход 2' : 'В поход 1'
  await page.getByRole('menuitem', { name: target }).click()
  await expect.poll(() => tripOf('Гречка')).not.toBe(before)
  // В списке гречка тоже в другом походе.
  const tripSection = page.getByRole('region', { name: target.replace('В поход', 'Поход') })
  await expect(tripSection.getByText('Гречка', { exact: true })).toBeVisible()
  // Перетаскивание мышью: «Гречка» — на заголовок исходного похода. На узком телефоне цель за краем
  // экрана, а эмуляция мыши в Playwright не прокручивает страницу при перетаскивании — там проверено меню.
  if ((page.viewportSize()?.width ?? 0) >= 700) {
    await tree
      .getByRole('row', { name: 'Гречка' })
      .dragTo(tree.getByRole('row', { name: before!.slice(2) }))
    await expect.poll(() => tripOf('Гречка')).toBe(before)
  }
  await expectAccessible(page)
})

test('касса и дневник: карточка закрывается Escape, пустой дневник объясняет, что сделать', async ({
  page,
}) => {
  await preparePlan(page)
  await page.goto('#/checkout')
  const show = page.getByRole('button', { name: 'Показать кассиру' })
  await show.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  // Фокус вернулся на кнопку, с которой открыли.
  await expect(show).toBeFocused()
  await page.getByRole('button', { name: 'Оплата прошла' }).click()
  await page.getByRole('button', { name: 'Сохранить в дневник' }).click()
  await expect(page.getByRole('alert')).toContainText('Выберите ответ хотя бы на один вопрос')
  await page
    .getByRole('radiogroup', { name: 'Выбрать блюдо' })
    .getByRole('radio', { name: 'Сам' })
    .locator('xpath=ancestor::label[1]')
    .click()
  await expect(page.getByRole('alert')).toHaveText('')
})

test('каталог: фильтр «Просто» остаётся в адресе и после перезагрузки', async ({ page }) => {
  await page.goto('#/catalog')
  await page.locator('[data-level=easy]').click()
  await expect(page).toHaveURL(/#\/catalog\?level=easy$/)
  await page.reload()
  await expect(page.locator('[data-level=easy]')).toHaveAttribute('data-selected', 'true')
})

test('клавиатура: в начале страницы — «Перейти к содержимому», она ведёт к заголовку', async ({
  page,
}) => {
  await page.goto('#/catalog')
  // При открытии экрана фокус на заголовке. Идём назад к началу страницы: первая ссылка — пропуск меню.
  const skip = page.getByRole('link', { name: 'Перейти к содержимому' })
  for (let i = 0; i < 30 && !(await skip.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Shift+Tab')
  }
  await expect(skip).toBeFocused()
  // И она — первый фокусируемый элемент страницы.
  expect(
    await skip.evaluate(
      (el) => el === document.querySelector('a[href], button, input, [tabindex="0"]'),
    ),
  ).toBe(true)
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('поиск магазина остаётся в адресе; по такой ссылке карта сама не грузится', async ({
  page,
}) => {
  const tiles: string[] = []
  page.on('request', (r) => {
    if (/tile\.openstreetmap\.org/.test(r.url())) tiles.push(r.url())
  })
  await page.goto('#/stores')
  await searchStore(page, 'Москва Профсоюзная')
  await expect(page).toHaveURL(/#\/stores\?q=/)
  await page.reload()
  await expect(page.getByRole('searchbox', { name: 'Город и улица' })).toHaveValue(
    'Москва Профсоюзная',
  )
  await expect(page.locator('.store-row').first()).toBeVisible()
  // Плитки карты после перезагрузки не запрашивались: подложка — только по нажатию.
  const before = tiles.length
  await page.waitForTimeout(500)
  expect(tiles.length).toBe(before)
})
