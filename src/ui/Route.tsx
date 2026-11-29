import type { ReactNode } from 'react'
import { t } from '../data'
import { IconCheck } from './Icons'

export type StationState = 'done' | 'now' | 'later'

export interface Station {
  id: string
  title: string
  status: string
  href: string
  state: StationState
  /** Что показать под текущей станцией: фото, кнопка. */
  more?: ReactNode
}

/**
 * Схема пути: станции на одной линии. Пройденные — заполненные кружки,
 * текущая — крупное кольцо «Вы здесь», будущие — серые кольца.
 */
export function RouteLine({ stations, label }: { stations: Station[]; label: string }) {
  return (
    <ol className="route" aria-label={label}>
      {stations.map((s) => (
        <li
          key={s.id}
          className={`station ${s.state}`}
          aria-current={s.state === 'now' ? 'step' : undefined}
        >
          <span className="station-dot" aria-hidden="true">
            {s.state === 'done' && <IconCheck />}
          </span>
          <a className="station-body" href={s.href}>
            <span className="station-title">{s.title}</span>
            <span className="station-status">
              {s.state === 'done' && <span className="visually-hidden">{t('route.done')}. </span>}
              {s.state === 'now' && <span className="visually-hidden">{t('route.now')}. </span>}
              {s.status}
            </span>
          </a>
          {s.state === 'now' && s.more && <div className="station-more">{s.more}</div>}
        </li>
      ))}
    </ol>
  )
}
