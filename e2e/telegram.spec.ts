import { expect, test, type Page } from '@playwright/test'

/**
 * Запуск как из Telegram: параметры в адресе (#tgWebAppPlatform=…), команды — через TelegramWebviewProxy,
 * как в приложениях Telegram. Заглушка записывает команды, чтобы проверить, что приложение с ними делает.
 */
async function openInTelegram(
  page: Page,
  {
    path = './',
    startParam,
    bg = '#17212b',
  }: { path?: string; startParam?: string; bg?: string } = {},
) {
  await page.addInitScript(() => {
    const calls: string[] = []
    ;(window as unknown as { __tg: string[] }).__tg = calls
    ;(window as unknown as { TelegramWebviewProxy: unknown }).TelegramWebviewProxy = {
      postEvent: (type: string, data: string) =>
        calls.push(data === '{}' ? type : `${type}:${data}`),
    }
  })
  const data = new URLSearchParams({
    auth_date: '1',
    hash: 'x',
    ...(startParam ? { start_param: startParam } : {}),
  })
  const hash = new URLSearchParams({
    tgWebAppData: data.toString(),
    tgWebAppVersion: '8.0',
    tgWebAppPlatform: 'tdesktop',
    tgWebAppThemeParams: JSON.stringify({ bg_color: bg, text_color: '#ffffff' }),
  })
  await page.goto(`${path}#${hash}`)
}

type TgWin = { Telegram: { WebView: { receiveEvent(t: string, d?: unknown): void } } }

const calls = (page: Page) => page.evaluate(() => (window as unknown as { __tg: string[] }).__tg)
const press = (page: Page, event: string) =>
  page.evaluate((e) => (window as unknown as TgWin).Telegram.WebView.receiveEvent(e), event)

test('в Telegram: главная (а не «Такой страницы нет»), тема и цвета Telegram, своя «Назад» скрыта', async ({
  page,
}) => {
  await openInTelegram(page)
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ясная покупка')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveClass(/in-telegram/)
  const c = await calls(page)
  expect(c).toEqual(expect.arrayContaining(['web_app_ready', 'web_app_expand']))
  expect(c).toContain('web_app_setup_swipe_behavior:{"allow_vertical_swipe":false}')
  expect(c).toContain('web_app_set_header_color:{"color":"#0f1318"}')

  await page.evaluate(() => (window.location.hash = '#/settings'))
  await expect(page.locator('.topbar .btn-back')).toBeHidden()
  await expect.poll(() => calls(page)).toContain('web_app_setup_back_button:{"is_visible":true}')
  await press(page, 'back_button_pressed')
  await expect(page).toHaveURL(/#\/$/)
})

test('после перезагрузки внутри Telegram режим Telegram сохраняется', async ({ page }) => {
  await openInTelegram(page)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/in-telegram/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('ссылка t.me/…?startapp=curator открывает режим куратора; светлая тема Telegram', async ({
  page,
}) => {
  await openInTelegram(page, { startParam: 'curator', bg: '#ffffff' })
  await expect(page).toHaveURL(/#\/curator$/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('смена темы в Telegram меняет тему приложения', async ({ page }) => {
  await openInTelegram(page, { bg: '#ffffff' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.evaluate(() =>
    (window as unknown as TgWin).Telegram.WebView.receiveEvent('theme_changed', {
      theme_params: { bg_color: '#000000' },
    }),
  )
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('куратор отправляет список в Telegram; «Взял» — с вибрацией', async ({ page }) => {
  await openInTelegram(page)
  await page.evaluate(() => (window.location.hash = '#/demo/curator'))
  await page.getByRole('button', { name: 'Отправить в Telegram' }).click()
  const share = (await calls(page)).find((x) => x.startsWith('web_app_open_tg_link:'))
  expect(share).toContain('/share/url?url=')
  expect(decodeURIComponent(share!)).toContain('t.me/yasnaya_pokupka_bot?startapp=p_')

  await page.evaluate(() => (window.location.hash = '#/shop'))
  await page.getByRole('button', { name: 'Взял' }).click()
  await expect
    .poll(() => calls(page))
    .toContain('web_app_trigger_haptic_feedback:{"type":"impact","impact_style":"light"}')
})

test('кнопка «Как это работает» в сообщении бота (?screen=tour) открывает тур', async ({
  page,
}) => {
  await openInTelegram(page, { path: './?screen=tour' })
  await expect(page.locator('.tour-card')).toBeVisible()
  expect(page.url()).not.toContain('screen=')
})

test('в обычном браузере режима Telegram нет', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('html')).not.toHaveClass(/in-telegram/)
})
