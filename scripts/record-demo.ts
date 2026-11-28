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
  await p.goto(BASE + '#/demo/curator')
  await p.waitForURL(/#\/curator/)
  await shot(p, '09-kurator', true)
  await p.goto(BASE + '#/demo/report')
  await p.waitForURL(/#\/diary/)
  await shot(p, '10-otchet-dnevnika', true)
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
  await p.getByRole('link', { name: /Что приготовить/ }).click()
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
  await p.getByRole('radio', { name: 'Пятёрочка' }).click()
  await pause(p, 600)
  await p.getByRole('radio', { name: '2 000 ₽' }).click()
  await pause(p, 2000)
  await p.getByRole('link', { name: 'Я в магазине' }).click()
  await pause(p)
  await p.getByRole('button', { name: 'Да, магазин подходит' }).click()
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
  await p.getByRole('button', { name: 'Покупка готова' }).click()
  await pause(p)
  for (const step of ['Выбрать блюдо', 'Собрать корзину', 'Оплатить на кассе']) {
    await p.getByRole('radiogroup', { name: step }).getByRole('radio', { name: 'Сам' }).click()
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
