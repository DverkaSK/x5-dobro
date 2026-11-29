import { memo, useEffect, useRef, type ReactNode } from 'react'
import { t } from '../data'
import { href } from '../router'
import { usePlan } from '../usePlan'
import {
  IconBack,
  IconBasket,
  IconBook,
  IconGear,
  IconHome,
  IconList,
  IconPeople,
  IconPin,
  IconPot,
} from './Icons'
import { Link } from 'react-aria-components'
import { Tip } from './Controls'
import { useWide } from './useWide'
import { TourCard } from './Tour'
import { setTelegramBack } from '../telegram'

interface Props {
  title: string
  /** Куда ведёт «Назад». Пустая строка — главная. undefined — без кнопки. */
  back?: string
  /** Главная кнопка внизу экрана. */
  action?: ReactNode
  curator?: boolean
  /** Нижняя панель разделов. В пошаговых сценариях (магазин, касса) её нет. */
  tabs?: boolean
  /** Короткая строка над заголовком. */
  eyebrow?: ReactNode
  /** Заголовок не показывать на экране (остаётся для диктора). */
  hideTitle?: boolean
  /** Вторая колонка на широком экране (деньги, сертификат). На телефоне — перед содержимым. */
  aside?: ReactNode
  /** На телефоне вторая колонка идёт после содержимого (по умолчанию — перед ним). */
  asideAfter?: boolean
  /**
   * Второстепенная часть второй колонки: на широком экране — в колонке под aside,
   * на телефоне — после содержимого, чтобы главное (список) было выше.
   */
  asideTail?: ReactNode
  /** Узкая колонка по центру на широком экране: пошаговые сценарии и тексты. */
  narrow?: boolean
  children: ReactNode
}

const TABS = [
  { route: '', key: 'tabs.home', Icon: IconHome },
  { route: 'catalog', key: 'tabs.catalog', Icon: IconPot },
  { route: 'plan', key: 'tabs.list', Icon: IconList },
  { route: 'shop', key: 'tabs.shop', Icon: IconBasket },
] as const

/** Какой раздел подсвечивать для текущего адреса. */
function activeTab(): string {
  const name = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? ''
  if (name === 'dish') return 'catalog'
  if (name === 'checkout') return 'shop'
  if (name === 'print') return 'curator'
  return name
}

/** Дополнительные разделы боковой панели на компьютере. */
const MORE = [
  { route: 'stores', key: 'stores.where', Icon: IconPin },
  { route: 'curator', key: 'home.curator', Icon: IconPeople },
  { route: 'diary', key: 'home.diary', Icon: IconBook },
  { route: 'settings', key: 'nav.settings', Icon: IconGear },
] as const

/** Боковая панель на широком экране: логотип и все разделы. */
const SideRail = memo(function SideRail({ count }: { count: number }) {
  const active = activeTab()
  const item = (route: string, key: string, Icon: (p: { filled?: boolean }) => ReactNode) => (
    <a
      key={route}
      href={href(route)}
      className={active === route ? 'active' : undefined}
      aria-current={active === route ? 'page' : undefined}
    >
      <Icon filled={active === route} />
      <span>{t(key)}</span>
      {route === 'plan' && count > 0 && <span className="rail-count">{count}</span>}
    </a>
  )
  return (
    <aside className="siderail no-print">
      <a className="rail-brand" href="#/">
        <img src="./favicon.svg" alt="" width={40} height={40} />
        <span translate="no">{t('app.title')}</span>
      </a>
      <nav aria-label={t('tabs.sections')}>
        {TABS.map(({ route, key, Icon }) => item(route, key, Icon))}
        <hr />
        {MORE.map(({ route, key, Icon }) => item(route, key, Icon))}
      </nav>
      <p className="rail-note">{t('app.unofficial')}</p>
    </aside>
  )
})

/** Число товаров приходит пропсом: панель перерисовывается, только когда оно меняется. */
const TabBar = memo(function TabBar({ count }: { count: number }) {
  const active = activeTab()
  return (
    <nav className="tabbar no-print" aria-label={t('tabs.label')}>
      {TABS.map(({ route, key, Icon }) => (
        <a
          key={route}
          href={href(route)}
          className={active === route ? 'active' : undefined}
          aria-current={active === route ? 'page' : undefined}
        >
          <span className="tab-icon">
            <Icon filled={active === route} />
            {route === 'plan' && count > 0 && (
              <span className="tab-badge" aria-hidden="true">
                {count}
              </span>
            )}
          </span>
          <span className="tab-label">{t(key)}</span>
        </a>
      ))}
    </nav>
  )
})

/** Экран: одна задача, заголовок, одна главная кнопка внизу. Кнопки «Послушать» — внутри, рядом с тем, что читают. */
export function Screen({
  title,
  back,
  action,
  curator,
  tabs = true,
  eyebrow,
  hideTitle,
  aside,
  asideAfter,
  asideTail,
  narrow,
  children,
}: Props) {
  const wide = useWide()
  const count = usePlan().lines.length
  const heading = useRef<HTMLHeadingElement>(null)
  const bar = useRef<HTMLElement>(null)
  // Нижняя панель меняет высоту (ценник в магазине, крупный шрифт): отступ снизу страницы — по её реальной высоте,
  // чтобы последний элемент не прятался под панелью.
  useEffect(() => {
    const el = bar.current
    if (!el) return
    const root = document.documentElement
    const ro = new ResizeObserver(() =>
      root.style.setProperty('--action-h', `${el.offsetHeight}px`),
    )
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--action-h')
    }
  }, [action])
  // В Telegram «Назад» — системная кнопка в шапке Telegram; ведёт туда же, куда «Назад» экрана.
  useEffect(() => setTelegramBack(back), [back])
  useEffect(() => {
    // Фокус на заголовок при смене экрана — экранный диктор сразу читает, где мы.
    heading.current?.focus({ preventScroll: true })
    document.title = `${title} — ${t('app.title')}`
  }, [title])
  const cls = [
    'screen',
    curator && 'curator-mode',
    action && 'has-action',
    tabs && 'has-tabs',
    aside && 'has-aside',
    narrow && 'is-narrow',
  ]
  return (
    <div className={cls.filter(Boolean).join(' ')}>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          heading.current?.focus()
        }}
      >
        {t('nav.skip')}
      </a>
      <SideRail count={count} />
      <div className="screen-main">
        <header className="topbar no-print">
          {curator && <div className="mode-band">{t('curator.badge')}</div>}
          <div className="topbar-row">
            {back !== undefined ? (
              <a className="btn btn-ghost btn-back" href={back === '' ? '#/' : back}>
                <IconBack />
                <span className="label">{t('nav.back')}</span>
              </a>
            ) : (
              <span className="brand">
                <img src="./favicon.svg" alt="" width={36} height={36} />
                <span translate="no">{t('app.title')}</span>
              </span>
            )}
            <span className="spacer" />
            <Tip text={t('nav.settings')}>
              <Link
                className="btn btn-ghost btn-icon topbar-settings"
                href={href('settings')}
                aria-label={t('nav.settings')}
              >
                <IconGear />
              </Link>
            </Tip>
          </div>
        </header>
        <main className="screen-body" id="main">
          <TourCard />
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1 ref={heading} tabIndex={-1} className={hideTitle ? 'visually-hidden' : undefined}>
            {title}
          </h1>
          {aside ? (
            <div className="screen-grid">
              {!asideAfter && (
                <div
                  className="screen-aside"
                  role="region"
                  aria-label={t('aside.label')}
                  tabIndex={0}
                >
                  {aside}
                  {wide && asideTail}
                </div>
              )}
              <div className="screen-content">
                {children}
                {!wide && asideTail && <div className="screen-tail">{asideTail}</div>}
              </div>
              {asideAfter && (
                <div
                  className="screen-aside"
                  role="region"
                  aria-label={t('aside.label')}
                  tabIndex={0}
                >
                  {aside}
                </div>
              )}
            </div>
          ) : (
            children
          )}
        </main>
        {action && (
          <footer className="actionbar no-print" ref={bar}>
            <div className="actionbar-inner">{action}</div>
          </footer>
        )}
      </div>
      {tabs && <TabBar count={count} />}
    </div>
  )
}
