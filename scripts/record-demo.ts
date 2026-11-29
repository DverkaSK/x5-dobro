/**
 * Скриншоты и видео сценария для заявки: npx tsx scripts/record-demo.ts [адрес сайта]
 * По умолчанию — локальная сборка (npx vite preview --port 4174).
 * Результат — docs/media/*.png и docs/media/demo.webm.
 */
import { chromium, type Page } from '@playwright/test'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'docs/media')
const BASE = process.argv[2] ?? 'http://localhost:4174/'
const VIEW = { width: 390, height: 844 }

mkdirSync(OUT, { recursive: true })
const pause = (p: Page, ms = 900) => p.waitForTimeout(ms)
/** Город для кадра «Где купить»: npx tsx scripts/record-demo.ts адрес город */
const CITY = process.argv[3] ?? 'Москва Профсоюзная'

/** Поиск магазина и выбор первого, где сертификат принимают. */
async function pickStore(p: Page) {
  const search = p.getByRole('searchbox', { name: 'Город и улица' })
  await search.fill(CITY)
  await search.press('Enter')
  await pause(p, 2500)
  await p.locator('.store-row', { hasText: 'Сертификат принимают' }).first().click()
  await pause(p, 1500)
}

async function shot(p: Page, name: string, full = false) {
  await pause(p, 400)
  await p.screenshot({ path: join(OUT, `${name}.png`), fullPage: full })
}

const browser = await chromium.launch()

// Скриншоты в высоком разрешении.
{
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, locale: 'ru-RU' })
  const p = await ctx.newPage()
  await p.goto(BASE + '#/')
  await shot(p, '01-glavnaya')
  await p.goto(BASE + '#/catalog')
  await shot(p, '02-katalog')
  await p.goto(BASE + '#/dish/grechka-s-tushenkoy')
  await shot(p, '03-bludo')
  await p.goto(BASE + '#/demo')
  await p.waitForURL(/#\/plan/)
  await shot(p, '04-spisok-pod-sertifikat')
  await p.goto(BASE + '#/demo/shop')
  await p.waitForURL(/#\/shop/)
  await shot(p, '05-v-magazine')
  await p.getByRole('button', { name: 'Не нашёл' }).click()
  await p.getByTestId('subs').scrollIntoViewIfNeeded()
  await shot(p, '06-zamena')
  await p.goto(BASE + '#/demo/checkout')
  await p.waitForURL(/#\/checkout/)
  await shot(p, '07-kassa')
  await p.getByRole('button', { name: 'Показать кассиру' }).click()
  await shot(p, '08-kartochka-kassira')
  await p.goto(BASE + '#/stores')
  await pickStore(p)
  await p.evaluate(() => window.scrollTo(0, 0))
  await shot(p, '11-gde-kupit')
  await p.goto(BASE + '#/demo/curator')
  await p.waitForURL(/#\/curator/)
  await shot(p, '09-kurator')
  await p.goto(BASE + '#/demo/report')
  await p.waitForURL(/#\/diary/)
  // В отчёте главное — рост по неделям: экран прокручен к нему, высота как у остальных кадров.
  await p
    .getByText('По неделям', { exact: true })
    .evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 150))
  await shot(p, '10-otchet-dnevnika')
  await ctx.close()
}

// Компьютер: боковая панель, вторая колонка, карта рядом со списком.
{
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'ru-RU',
  })
  const p = await ctx.newPage()
  await p.goto(BASE + '#/demo')
  await p.waitForURL(/#\/plan/)
  await p.goto(BASE + '#/')
  await shot(p, '12-kompyuter-glavnaya')
  await p.goto(BASE + '#/plan')
  await shot(p, '13-kompyuter-spisok')
  await p.goto(BASE + '#/stores')
  await pickStore(p)
  await p.evaluate(() => window.scrollTo(0, 0))
  await shot(p, '14-kompyuter-gde-kupit')
  await ctx.close()
}

// Видео сценария «блюдо → магазин → касса → дневник».
{
  const tmp = join(OUT, 'tmp-video')
  const ctx = await browser.newContext({
    viewport: VIEW,
    locale: 'ru-RU',
    recordVideo: { dir: tmp, size: VIEW },
  })
  const p = await ctx.newPage()
  await p.goto(BASE + '#/')
  await pause(p, 1500)
  await p.getByRole('link', { name: 'Выбрать блюда' }).click()
  await pause(p)
  await p.getByRole('link', { name: /Гречка с тушёнкой/ }).click()
  await pause(p, 1500)
  await p.getByRole('button', { name: 'Добавить в список' }).click()
  await pause(p)
  await p.goto(BASE + '#/dish/yaichnitsa-s-pomidorami-i-zelenyu')
  await pause(p)
  await p.getByRole('button', { name: 'Добавить в список' }).click()
  await pause(p)
  await p.getByRole('link', { name: 'Перейти к списку' }).click()
  await pause(p)
  await p.getByRole('radio', { name: 'Пятёрочка' }).locator('xpath=ancestor::label[1]').click()
  await pause(p, 600)
  await p.getByRole('radio', { name: '2 000 ₽' }).locator('xpath=ancestor::label[1]').click()
  await pause(p, 2000)
  await p.getByRole('link', { name: 'Я в магазине' }).click()
  await pause(p)
  await pickStore(p)
  await p.getByRole('button', { name: 'Иду в этот магазин' }).click()
  await pause(p, 1500)
  for (let i = 0; i < 2; i++) {
    await p.getByRole('button', { name: 'Взял' }).click()
    await pause(p, 1200)
  }
  await p.getByRole('button', { name: 'Не нашёл' }).click()
  await pause(p, 1500)
  const take = p.getByRole('button', { name: 'Возьму это' }).first()
  if (await take.count()) await take.click()
  else await p.getByRole('button', { name: 'Пропустить товар' }).click()
  await pause(p, 1200)
  while ((await p.getByRole('button', { name: 'Взял' }).count()) > 0) {
    await p.getByRole('button', { name: 'Взял' }).click()
    await pause(p, 700)
  }
  await pause(p, 1200)
  await p.getByRole('link', { name: 'Идём на кассу' }).click()
  await pause(p, 1500)
  await p.getByRole('button', { name: 'Показать кассиру' }).click()
  await pause(p, 2000)
  await p.getByRole('button', { name: 'Закрыть' }).click()
  await p.getByRole('button', { name: 'Сертификат не приняли' }).click()
  await pause(p, 1500)
  await p.getByRole('button', { name: 'Оплата прошла' }).click()
  await pause(p)
  for (const step of ['Выбрать блюдо', 'Собрать корзину', 'Оплатить на кассе']) {
    await p
      .getByRole('radiogroup', { name: step })
      .getByRole('radio', { name: 'Сам' })
      .locator('xpath=ancestor::label[1]')
      .click()
    await pause(p, 400)
  }
  await p.getByRole('button', { name: 'Сохранить в дневник' }).click()
  await pause(p, 2000)
  await ctx.close()
  const file = readdirSync(tmp).find((f) => f.endsWith('.webm'))
  if (file) renameSync(join(tmp, file), join(OUT, 'demo.webm'))
  rmSync(tmp, { recursive: true, force: true })
}

await browser.close()
console.log(`Готово: ${readdirSync(OUT).join(', ')}`)
