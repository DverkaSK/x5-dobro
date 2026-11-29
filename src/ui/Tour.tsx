import { useSyncExternalStore } from 'react'
import { t } from '../data'
import { IconBack, IconCheck, IconX } from './Icons'

/**
 * Тур «Посмотреть за 2 минуты» для жюри и фонда: шесть шагов по настоящим экранам
 * с готовым примером. Карточка тура стоит в начале экрана (а не поверх), поэтому ничего не закрывает.
 * Шаг хранится в sessionStorage: тур живёт, пока открыта вкладка.
 */
export const TOUR_STEPS = [
  { key: 'dish', hash: '#/dish/grechka-s-tushenkoy' },
  { key: 'plan', hash: '#/plan' },
  { key: 'stores', hash: '#/stores' },
  { key: 'shop', hash: '#/shop' },
  { key: 'checkout', hash: '#/checkout' },
  { key: 'diary', hash: '#/diary' },
] as const

const KEY = 'yasnaya-pokupka:tour'
const listeners = new Set<() => void>()

function read(): number | null {
  try {
    const v = window.sessionStorage.getItem(KEY)
    return v === null ? null : Number(v)
  } catch {
    return null
  }
}

function write(step: number | null) {
  try {
    if (step === null) window.sessionStorage.removeItem(KEY)
    else window.sessionStorage.setItem(KEY, String(step))
  } catch {
    // Без sessionStorage тур просто не запоминается между экранами.
  }
  listeners.forEach((l) => l())
}

export function goToStep(step: number) {
  write(step)
  window.location.hash = TOUR_STEPS[step]!.hash
}

export function startTour() {
  goToStep(0)
}

export function endTour() {
  write(null)
  window.location.hash = '#/fund'
}

export function useTourStep(): number | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    read,
    () => null,
  )
}

/** Карточка шага тура. Рисует её Screen над заголовком экрана. */
export function TourCard() {
  const step = useTourStep()
  if (step === null || !TOUR_STEPS[step]) return null
  const { key } = TOUR_STEPS[step]
  const last = step === TOUR_STEPS.length - 1
  return (
    <aside className="tour-card no-print" aria-labelledby="tour-title">
      <div className="tour-head">
        <ol
          className="tour-line"
          aria-label={t('tour.step', { n: step + 1, total: TOUR_STEPS.length })}
        >
          {TOUR_STEPS.map((s, i) => (
            <li
              key={s.key}
              className={i < step ? 'done' : i === step ? 'current' : ''}
              aria-current={i === step ? 'step' : undefined}
            />
          ))}
        </ol>
        <span className="tour-count" aria-hidden="true">
          {t('tour.step', { n: step + 1, total: TOUR_STEPS.length })}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-icon tour-close"
          aria-label={t('tour.close')}
          onClick={() => endTour()}
        >
          <IconX />
        </button>
      </div>
      <h2 id="tour-title">{t(`tour.${key}.title`)}</h2>
      <p>{t(`tour.${key}.text`)}</p>
      <div className="tour-nav">
        {step > 0 && (
          <button type="button" className="btn btn-quiet" onClick={() => goToStep(step - 1)}>
            <IconBack />
            {t('tour.prev')}
          </button>
        )}
        <button
          type="button"
          className="btn btn-on-dark tour-next"
          onClick={() => (last ? endTour() : goToStep(step + 1))}
        >
          {last ? <IconCheck /> : null}
          {last ? t('tour.done') : t('tour.next')}
        </button>
      </div>
    </aside>
  )
}
