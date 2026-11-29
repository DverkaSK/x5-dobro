/**
 * Картинки для Telegram-бота:
 *   public/tg/banner-640.png  — 640×360, для BotFather (/setdescriptionpic): окно «Что умеет этот бот?»;
 *   public/tg/welcome.png     — 1280×720, приветствие после /start (бот отправляет по ссылке с сайта):
 *                               другая картинка — первый шаг «Что приготовим?», чтобы не повторять баннер;
 *   public/tg/avatar.png      — 640×640, аватарка бота (/setuserpic). Telegram обрезает её кругом,
 *                               поэтому знак уменьшен и стоит по центру синего квадрата.
 * Запуск: npx tsx scripts/telegram/render-assets.ts
 */
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const out = (f: string) => resolve('public/tg', f)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
await page.goto(pathToFileURL(resolve('scripts/telegram/banner.html')).href)
await page.evaluate(() => document.fonts.ready)
await page.locator('#banner').screenshot({ path: out('banner-640.png') })

const hi = await browser.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 })
await hi.goto(pathToFileURL(resolve('scripts/telegram/welcome.html')).href)
await hi.evaluate(() => document.fonts.ready)
await hi.locator('#welcome').screenshot({ path: out('welcome.png') })

// Аватарка: синий квадрат во весь кадр, корзинка в безопасном круге.
const logo = readFileSync('public/favicon.svg', 'utf8')
const inner = logo
  .replace(/^<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect[^>]*\/>/, '')
const avatar = await browser.newPage({ viewport: { width: 640, height: 640 } })
await avatar.setContent(
  `<style>html,body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="640" height="640">` +
    `<rect width="64" height="64" fill="#1f4fd6"/><g transform="translate(32 33) scale(0.66) translate(-32 -33.5)">${inner}</g></svg>`,
)
await avatar.screenshot({ path: out('avatar.png') })

await browser.close()
console.log('Готово: public/tg/banner-640.png, welcome.png, avatar.png')
