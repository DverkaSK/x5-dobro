/**
 * Приложение внутри Telegram (Mini App). Скрипт Telegram подключает index.html — только когда
 * страницу открыл Telegram, поэтому в обычном браузере чужих запросов нет.
 * Здесь: тема и цвета как в Telegram, системная кнопка «Назад», вибрация, ссылки и «Отправить в Telegram».
 * Данные пользователя Telegram (initData) приложение не читает и никуда не отправляет.
 */

/** Адрес бота: ссылки вида t.me/<бот>?startapp=… открывают приложение сразу в Telegram. */
export const BOT_USERNAME = 'yasnaya_pokupka_bot'

interface TgButton {
  show(): void
  hide(): void
  onClick(cb: () => void): void
  offClick(cb: () => void): void
}

export interface TgWebApp {
  platform: string
  version: string
  colorScheme: 'light' | 'dark'
  initDataUnsafe: { start_param?: string }
  ready(): void
  expand(): void
  isVersionAtLeast(v: string): boolean
  disableVerticalSwipes?(): void
  setHeaderColor(color: string): void
  setBackgroundColor(color: string): void
  setBottomBarColor?(color: string): void
  openLink(url: string): void
  openTelegramLink(url: string): void
  onEvent(event: string, cb: () => void): void
  offEvent(event: string, cb: () => void): void
  BackButton: TgButton
  HapticFeedback: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void
    notificationOccurred(type: 'error' | 'success' | 'warning'): void
    selectionChanged(): void
  }
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp }
  }
}

/** Telegram, если страница открыта в нём; иначе null. Вне Telegram скрипт сообщает platform 'unknown'. */
export function tg(): TgWebApp | null {
  const w = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined
  return w && w.platform && w.platform !== 'unknown' ? w : null
}

const at = (v: string) => tg()?.isVersionAtLeast(v) ?? false

/** startapp-параметр допускает только A–Z, a–z, 0–9, «_» и «-». Код списка (lz-string) кодируем обратимо. */
export function toStartParam(code: string): string {
  return code.replace(/_/g, '_u').replace(/\+/g, '_p').replace(/\$/g, '_d')
}
export function fromStartParam(param: string): string {
  return param.replace(/_[upd]/g, (m) => ({ _u: '_', _p: '+', _d: '$' })[m]!)
}

/** Куда открыть приложение по параметру ссылки t.me/<бот>?startapp=… */
export function startHash(param: string | undefined): string {
  if (!param) return '#/'
  if (param.startsWith('p_')) return `#/p/${fromStartParam(param.slice(2))}`
  if (param.startsWith('dish_')) return `#/dish/${param.slice(5)}`
  if (param === 'tour') return '#/demo/tour'
  if (['curator', 'fund', 'diary', 'catalog', 'plan', 'stores'].includes(param)) return `#/${param}`
  return '#/'
}

/** Ссылка на список для отправки в Telegram: откроется сразу в приложении внутри Telegram. */
export function telegramPlanLink(code: string, webLink: string): string {
  const param = `p_${toStartParam(code)}`
  return param.length <= 512 ? `https://t.me/${BOT_USERNAME}?startapp=${param}` : webLink
}

/**
 * Запуск внутри Telegram — до первой отрисовки React: Telegram добавляет к адресу
 * «#tgWebAppData=…», а приложение живёт на маршрутах «#/…», поэтому адрес заменяем на нужный экран.
 */
export function initTelegram(): void {
  const app = tg()
  if (!app) return
  document.documentElement.classList.add('in-telegram')
  if (/tgWebApp/.test(window.location.hash) || window.location.hash === '') {
    // Экран: из ссылки t.me/<бот>?startapp=… или из кнопки в сообщении бота (адрес …?screen=curator).
    const params = new URLSearchParams(window.location.search)
    const hash = startHash(app.initDataUnsafe?.start_param ?? params.get('screen') ?? undefined)
    params.delete('screen')
    const search = params.toString() ? `?${params}` : ''
    window.history.replaceState(null, '', window.location.pathname + search + hash)
  }
  app.ready()
  app.expand()
  // Свайп вниз закрывает приложение — мешает прокрутке списка и перетаскиванию отделов.
  if (at('7.7')) app.disableVerticalSwipes?.()

  // Ссылки на другие сайты (рецепты «Ясных рецептов») — через Telegram, а не внутри приложения.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.(
      'a[target="_blank"]',
    ) as HTMLAnchorElement | null
    if (!a || !/^https?:/.test(a.href)) return
    e.preventDefault()
    app.openLink(a.href)
  })
}

/** Цвета шапки и фона Telegram — как у приложения (после смены темы). */
export function syncTelegramColors(): void {
  const app = tg()
  if (!app) return
  const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()
  if (!/^#[0-9a-f]{6}$/i.test(ground)) return
  if (at('6.1')) {
    app.setHeaderColor(ground)
    app.setBackgroundColor(ground)
  }
  if (at('7.10')) app.setBottomBarColor?.(ground)
}

/** Тема Telegram, если «Как в телефоне» и приложение открыто в Telegram. */
export function telegramScheme(): 'light' | 'dark' | null {
  return tg()?.colorScheme ?? null
}

export function onTelegramTheme(cb: () => void): () => void {
  const app = tg()
  if (!app) return () => {}
  app.onEvent('themeChanged', cb)
  return () => app.offEvent('themeChanged', cb)
}

/** Системная кнопка «Назад» Telegram ведёт туда же, куда «Назад» экрана. */
export function setTelegramBack(target: string | undefined): () => void {
  const app = tg()
  if (!app || !at('6.1')) return () => {}
  if (target === undefined) {
    app.BackButton.hide()
    return () => {}
  }
  const go = () => {
    window.location.hash = target === '' ? '#/' : target
  }
  app.BackButton.onClick(go)
  app.BackButton.show()
  return () => app.BackButton.offClick(go)
}

/** Лёгкая отдача: «Взял» — light, всё собрано и оплачено — success. */
export function haptic(kind: 'light' | 'success' | 'warning' | 'select'): void {
  const app = tg()
  if (!app || !at('6.1')) return
  if (kind === 'light') app.HapticFeedback.impactOccurred('light')
  else if (kind === 'select') app.HapticFeedback.selectionChanged()
  else app.HapticFeedback.notificationOccurred(kind)
}

/** «Отправить в Telegram»: окно выбора чата с готовым текстом и ссылкой. */
export function shareToTelegram(url: string, text: string): boolean {
  const app = tg()
  if (!app) return false
  app.openTelegramLink(
    `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  )
  return true
}
