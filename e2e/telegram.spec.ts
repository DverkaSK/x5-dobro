import { expect, test, type Page } from '@playwright/test'

/** Заглушка Telegram.WebApp: записывает вызовы, чтобы проверить, что приложение с ними делает. */
async function asTelegram(page: Page, startParam?: string, scheme: 'light' | 'dark' = 'dark') {
  await page.addInitScript(
    ({ startParam, scheme }) => {
      const calls: string[] = []
      const handlers: Record<string, () => void> = {}
      ;(window as unknown as { __tg: string[] }).__tg = calls
      const rec = (name: string) => (arg?: unknown) => {
        calls.push(arg === undefined ? name : `${name}:${String(arg)}`)
      }
      ;(window as unknown as { Telegram: unknown }).Telegram = {
        WebApp: {
          platform: 'android',
          version: '8.0',
          colorScheme: scheme,
          initDataUnsafe: { start_param: startParam },
          isVersionAtLeast: () => true,
          ready: rec('ready'),
          expand: rec('expand'),
          disableVerticalSwipes: rec('disableVerticalSwipes'),
          setHeaderColor: rec('header'),
          setBackgroundColor: rec('background'),
          setBottomBarColor: rec('bottomBar'),
          openLink: rec('openLink'),
          openTelegramLink: rec('openTelegramLink'),
          onEvent: (e: string, cb: () => void) => (handlers[e] = cb),
          offEvent: () => {},
          BackButton: {
            show: rec('back.show'),
            hide: rec('back.hide'),
            onClick: (cb: () => void) =>
              ((window as unknown as { __back: () => void }).__back = cb),
            offClick: () => {},
          },
          HapticFeedback: {
            impactOccurred: rec('haptic'),
            notificationOccurred: rec('notify'),
            selectionChanged: rec('select'),
          },
        },
      }
    },
    { startParam, scheme },
  )
}

const calls = (page: Page) => page.evaluate(() => (window as unknown as { __tg: string[] }).__tg)

test('в Telegram: ready и expand, тема и цвета Telegram, своя «Назад» скрыта', async ({ page }) => {
  await asTelegram(page, undefined, 'dark')
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveClass(/in-telegram/)
  const c = await calls(page)
  expect(c).toEqual(expect.arrayContaining(['ready', 'expand', 'disableVerticalSwipes']))
  expect(c).toContain('header:#0f1318')

  await page.goto('./#/settings')
  await expect(page.locator('.topbar .btn-back')).toBeHidden()
  await expect.poll(() => calls(page)).toContain('back.show')
  await page.evaluate(() => (window as unknown as { __back: () => void }).__back())
  await expect(page).toHaveURL(/#\/$/)
})

test('ссылка t.me/…?startapp=curator открывает режим куратора', async ({ page }) => {
  await asTelegram(page, 'curator', 'light')
  await page.goto('./')
  await expect(page).toHaveURL(/#\/curator$/)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('куратор отправляет список в Telegram; «Взял» — с вибрацией', async ({ page }) => {
  await asTelegram(page)
  await page.goto('./#/demo/curator')
  await page.getByRole('button', { name: 'Отправить в Telegram' }).click()
  const share = (await calls(page)).find((x) => x.startsWith('openTelegramLink:'))
  expect(share).toContain('https://t.me/share/url?url=')
  expect(decodeURIComponent(share!)).toContain('t.me/yasnaya_pokupka_bot?startapp=p_')

  await page.goto('./#/shop')
  await page.getByRole('button', { name: 'Взял' }).click()
  await expect.poll(() => calls(page)).toContain('haptic:light')
})

test('кнопка «Как это работает» в сообщении бота (?screen=tour) открывает тур', async ({
  page,
}) => {
  await asTelegram(page)
  await page.goto('./?screen=tour')
  await expect(page.locator('.tour-card')).toBeVisible()
  expect(page.url()).not.toContain('screen=')
})
