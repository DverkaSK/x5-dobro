import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { expectAccessible, preparePlan } from './helpers'

test('куратор собирает план, покупатель открывает ту же ссылку', async ({ page, browser }) => {
  await preparePlan(page, {
    dishes: ['otvarnaya-grechka', 'oladi'],
    chain: 'Перекрёсток',
    budget: '5 000 ₽',
  })
  await page.goto('#/curator')
  await expect(page.getByTestId('qr').locator('svg')).toBeVisible()
  await expectAccessible(page)
  const link = await page.locator('#plan-link').inputValue()
  expect(link).toMatch(/#\/p\//)
  const planTotal = await page.locator('.money .numbers span').first().textContent()

  // Новый «телефон» без сохранённых данных.
  const other = await browser.newContext()
  const p2 = await other.newPage()
  await p2.goto(link)
  await expect(p2.getByRole('heading', { level: 1 })).toHaveText('Список от куратора')
  await expect(p2.getByText('Сертификат: 5 000 ₽')).toBeVisible()
  await p2.getByRole('button', { name: 'Посмотреть список' }).click()
  await expect(p2.getByRole('radio', { name: 'Перекрёсток' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await expect(p2.locator('.money .numbers span').first()).toHaveText(planTotal ?? '')
  await other.close()
})

test('повреждённая ссылка — понятное сообщение', async ({ page }) => {
  await page.goto('#/p/obrezannaya-ssylka')
  await expect(page.getByRole('alert')).toHaveText(
    'Ссылка не открылась. Попросите прислать её ещё раз.',
  )
})

test('в ссылке нет имени из отчёта', async ({ page }) => {
  await preparePlan(page)
  await page.goto('#/diary')
  await page.goto('#/curator')
  const link = await page.locator('#plan-link').inputValue()
  expect(decodeURIComponent(link)).not.toMatch(/[А-Яа-я]/)
})

test('печатная версия: список с галочками, карточка кассира, шаги', async ({
  page,
  browserName,
}, info) => {
  test.skip(
    browserName !== 'chromium' || info.project.name !== 'desktop-1280',
    'PDF — только в одном проекте',
  )
  await preparePlan(page)
  await page.goto('#/print')
  await expect(page.getByTestId('print-list').locator('li')).not.toHaveCount(0)
  await expect(page.getByText('Карточка для кассира')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.topbar')).toBeHidden()
  const pdf = await page.pdf({ format: 'A4', path: info.outputPath('plan.pdf') })
  expect(pdf.byteLength).toBeGreaterThan(10_000)
})

test('отчёт по дневнику: итоги, имя не сохраняется, CSV скачивается', async ({ page }) => {
  await page.goto('#/')
  const today = new Date()
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const day = (n: number) => iso(new Date(Date.UTC(today.getFullYear(), today.getMonth(), n)))
  await page.evaluate(
    (entries) => localStorage.setItem('yasnaya-pokupka:diary', JSON.stringify(entries)),
    [
      { date: day(1), steps: { choose: 'help', collect: 'help', pay: 'hint' } },
      { date: day(9), steps: { choose: 'self', collect: 'self', pay: 'self', cook: 'hint' } },
    ],
  )
  await page.goto('#/diary')
  await page.reload()
  const report = page.getByTestId('report')
  await expect(report).toContainText('Походов в магазин: 2')
  await expect(report).toContainText('Шагов сделано самостоятельно: 43 %')
  await page.getByLabel('Имя для отчёта (не сохраняется)').fill('Иван')
  await expect(report).toContainText('Участник: Иван')
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }))
  expect(storage).not.toContain('Иван')

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Скачать таблицу CSV' }).click()
  const file = await (await download).path()
  const csv = readFileSync(file, 'utf8')
  expect(csv).toContain('Дата;Выбрать блюдо')
  expect(csv.split('\n').filter((l) => l.trim())).toHaveLength(3)
})
