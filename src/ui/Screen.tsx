import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../data'
import { href } from '../router'
import { useStore } from '../state'
import { IconBack, IconGear } from './Icons'
import { ListenButton } from './ListenButton'

interface Props {
  title: string
  /** Текст для озвучки экрана. Если не задан — читается заголовок. */
  speech?: string
  /** Куда ведёт «Назад». Пустая строка — главная. undefined — без кнопки. */
  back?: string
  /** Главная кнопка внизу экрана. */
  action?: ReactNode
  curator?: boolean
  children: ReactNode
}

/** Экран: одна задача, заголовок, «Послушать», одна главная кнопка внизу. */
export function Screen({ title, speech, back, action, curator, children }: Props) {
  const { state } = useStore()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    // Фокус на заголовок при смене экрана — экранный диктор сразу читает, где мы.
    heading.current?.focus({ preventScroll: true })
    document.title = `${title} — ${t('app.title')}`
  }, [title])
  return (
    <div className={`screen${curator ? ' curator-mode' : ''}`}>
      <header className="topbar no-print">
        {back !== undefined && (
          <a className="btn" href={back === '' ? '#/' : back}>
            <IconBack />
            <span className="label">{t('nav.back')}</span>
          </a>
        )}
        {curator ? (
          <span className="mode-badge spacer">{t('curator.badge')}</span>
        ) : (
          <span className="spacer" />
        )}
        <ListenButton text={speech ?? title} auto={state.settings.autoSpeak} />
        <a
          className="btn"
          href={href('settings')}
          aria-label={t('nav.settings')}
          title={t('nav.settings')}
        >
          <IconGear />
        </a>
      </header>
      <div className="screen-body">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {children}
      </div>
      {action && <footer className="actionbar no-print">{action}</footer>}
    </div>
  )
}
