/**
 * Приложение внутри Telegram (Mini App) — без скрипта с telegram.org.
 * Telegram сам передаёт в адресе страницы платформу, версию и цвета темы («#tgWebAppPlatform=…»),
 * а команды принимает через свой мост: TelegramWebviewProxy в приложениях, postMessage в веб-версии.
 * Поэтому приложение не зависит от загрузки чужого скрипта, а в обычном браузере чужих запросов нет.
 * Здесь: тема и цвета как в Telegram, системная кнопка «Назад», вибрация, ссылки и «Отправить в Telegram».
 * Данные пользователя Telegram (tgWebAppData) приложение не читает и никуда не отправляет:
 * из них берётся только start_param — какой экран открыть.
 */

/** Адрес бота: ссылки вида t.me/<бот>?startapp=… открывают приложение сразу в Telegram. */
export const BOT_USERNAME = 'yasnaya_pokupka_bot'

const STORE = 'yasnaya-pokupka:tg'

interface Launch {
  platform: string
  version: string
  bg?: string
  startParam?: string
}

type Handler = (data: Record<string, unknown>) => void

declare global {
  interface Window {
    TelegramWebviewProxy?: { postEvent(type: string, data: string): void }
    Telegram?: { WebView?: { receiveEvent(type: string, data?: unknown): void } }
    TelegramGameProxy?: { receiveEvent(type: string, data?: unknown): void }
  }
}

let launch: Launch | null = null
const handlers: Record<string, Set<Handler>> = {}

/** Параметры запуска из адреса «#tgWebAppPlatform=…&tgWebAppVersion=…&tgWebAppThemeParams=…». */
export function parseLaunch(hash: string): Launch | null {
  if (!/tgWebApp(Platform|Version|Data)=/.test(hash)) return null
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  let bg: string | undefined
  try {
    bg = (JSON.parse(p.get('tgWebAppThemeParams') ?? '{}') as { bg_color?: string }).bg_color
  } catch {
    /* цвета не пришли — тема как в телефоне */
  }
  const data = new URLSearchParams(p.get('tgWebAppData') ?? '')
  return {
    platform: p.get('tgWebAppPlatform') ?? 'unknown',
    version: p.get('tgWebAppVersion') ?? '6.0',
    bg,
    startParam: p.get('tgWebAppStartParam') ?? data.get('start_param') ?? undefined,
  }
}

function readLaunch(): Launch | null {
  const fromHash = parseLaunch(window.location.hash)
  try {
    if (fromHash) sessionStorage.setItem(STORE, JSON.stringify(fromHash))
    else return JSON.parse(sessionStorage.getItem(STORE) ?? 'null') as Launch | null
  } catch {
    /* хранилище недоступно — работаем по адресу */
  }
  return fromHash
}

/** Открыто ли приложение в Telegram (после initTelegram). */
export function tg(): boolean {
  return launch !== null && launch.platform !== 'unknown'
}

/** Версия Telegram не ниже v: старые версии не знают новых команд. */
export function versionAtLeast(version: string, v: string): boolean {
  const a = version.split('.').map(Number)
  const b = v.split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d) return d > 0
  }
  return true
}
const at = (v: string) => tg() && versionAtLeast(launch!.version, v)

/** Команда Telegram: в приложениях — через TelegramWebviewProxy, в веб-версии — сообщением окну Telegram. */
function post(type: string, data: Record<string, unknown> = {}): void {
  try {
    if (window.TelegramWebviewProxy)
      window.TelegramWebviewProxy.postEvent(type, JSON.stringify(data))
    else if (window.parent !== window)
      window.parent.postMessage(JSON.stringify({ eventType: type, eventData: data }), '*')
  } catch {
    /* Telegram не принял команду — приложение работает и без неё */
  }
}

function receive(type: string, data?: unknown): void {
  const d = (typeof data === 'object' && data ? data : {}) as Record<string, unknown>
  handlers[type]?.forEach((h) => h(d))
}

function on(type: string, h: Handler): () => void {
  ;(handlers[type] ??= new Set()).add(h)
  return () => handlers[type]?.delete(h)
}

/** Тёмный ли цвет — так же решает сам Telegram (colorScheme). */
export function isDark(hex: string): boolean {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return false
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x!, 16))
  return Math.sqrt(0.299 * r! * r! + 0.587 * g! * g! + 0.114 * b! * b!) < 120
}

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
  const fresh = /tgWebApp/.test(window.location.hash)
  launch = readLaunch()
  if (!tg()) {
    // Адрес от Telegram без платформы — всё равно не показываем «Такой страницы нет».
    if (fresh) window.history.replaceState(null, '', window.location.pathname + '#/')
    return
  }
  // Telegram вызывает эти функции, когда меняется тема или нажата «Назад».
  window.Telegram = { ...window.Telegram, WebView: { receiveEvent: receive } }
  window.TelegramGameProxy = { receiveEvent: receive }
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || typeof e.data !== 'string') return
    try {
      const { eventType, eventData } = JSON.parse(e.data) as {
        eventType?: string
        eventData?: unknown
      }
      if (eventType) receive(eventType, eventData)
    } catch {
      /* чужое сообщение */
    }
  })
  on('theme_changed', (d) => {
    const bg = (d.theme_params as { bg_color?: string } | undefined)?.bg_color
    if (bg && launch) launch.bg = bg
  })

  document.documentElement.classList.add('in-telegram')
  if (fresh || window.location.hash === '') {
    // Экран: из ссылки t.me/<бот>?startapp=… или из кнопки в сообщении бота (адрес …?screen=curator).
    const params = new URLSearchParams(window.location.search)
    const hash = startHash((fresh && launch!.startParam) || params.get('screen') || undefined)
    params.delete('screen')
    const search = params.toString() ? `?${params}` : ''
    window.history.replaceState(null, '', window.location.pathname + search + hash)
  }
  post('web_app_ready')
  post('web_app_expand')
  // Свайп вниз закрывает приложение — мешает прокрутке списка и перетаскиванию отделов.
  if (at('7.7')) post('web_app_setup_swipe_behavior', { allow_vertical_swipe: false })

  // Ссылки на другие сайты (рецепты «Ясных рецептов») — через Telegram, а не внутри приложения.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.(
      'a[target="_blank"]',
    ) as HTMLAnchorElement | null
    if (!a || !/^https?:/.test(a.href) || !at('6.1')) return
    e.preventDefault()
    post('web_app_open_link', { url: a.href })
  })
}

/** Цвета шапки и фона Telegram — как у приложения (после смены темы). */
export function syncTelegramColors(): void {
  if (!tg()) return
  const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()
  if (!/^#[0-9a-f]{6}$/i.test(ground)) return
  if (at('6.9')) post('web_app_set_header_color', { color: ground })
  if (at('6.1')) post('web_app_set_background_color', { color: ground })
  if (at('7.10')) post('web_app_set_bottom_bar_color', { color: ground })
}

/** Тема Telegram, если «Как в телефоне» и приложение открыто в Telegram. */
export function telegramScheme(): 'light' | 'dark' | null {
  if (!tg() || !launch!.bg) return null
  return isDark(launch!.bg) ? 'dark' : 'light'
}

export function onTelegramTheme(cb: () => void): () => void {
  if (!tg()) return () => {}
  return on('theme_changed', () => cb())
}

/** Системная кнопка «Назад» Telegram ведёт туда же, куда «Назад» экрана. */
export function setTelegramBack(target: string | undefined): () => void {
  if (!at('6.1')) return () => {}
  if (target === undefined) {
    post('web_app_setup_back_button', { is_visible: false })
    return () => {}
  }
  const off = on('back_button_pressed', () => {
    window.location.hash = target === '' ? '#/' : target
  })
  post('web_app_setup_back_button', { is_visible: true })
  return off
}

/** Лёгкая отдача: «Взял» — light, всё собрано и оплачено — success. */
export function haptic(kind: 'light' | 'success' | 'warning' | 'select'): void {
  if (!at('6.1')) return
  post(
    'web_app_trigger_haptic_feedback',
    kind === 'light'
      ? { type: 'impact', impact_style: 'light' }
      : kind === 'select'
        ? { type: 'selection_change' }
        : { type: 'notification', notification_type: kind },
  )
}

/** «Отправить в Telegram»: окно выбора чата с готовым текстом и ссылкой. */
export function shareToTelegram(url: string, text: string): boolean {
  if (!tg()) return false
  const path = `/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
  if (at('6.1')) post('web_app_open_tg_link', { path_full: path })
  else window.location.href = `https://t.me${path}`
  return true
}
