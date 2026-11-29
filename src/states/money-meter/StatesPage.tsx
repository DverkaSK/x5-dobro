/**
 * Временная страница состояний MoneyMeter (скилл state-machine). Удаляется одной папкой.
 * Адрес (только в разработке): #/states/money-meter?__state=enough
 */
import { useEffect } from 'react'
import { initialState, StoreProvider } from '../../state'
import { MoneyMeter } from '../../ui/Money'
import { parseHash } from '../../router'
import './switcher.css'

type Fixture = { label: string; total: number; budget: number; simple: boolean }

const GROUPS: { id: string; title: string; states: Record<string, Fixture> }[] = [
  {
    id: 'money',
    title: 'Деньги',
    states: {
      enough: { label: 'Хватает', total: 743, budget: 2000, simple: false },
      'little-left': { label: 'Осталось мало', total: 1890, budget: 2000, simple: false },
      exact: { label: 'Ровно в сумму', total: 2000, budget: 2000, simple: false },
      'not-enough': { label: 'Не хватает', total: 2380, budget: 2000, simple: false },
    },
  },
  {
    id: 'simple',
    title: 'Без рублей',
    states: {
      'simple-enough': { label: 'Хватает', total: 743, budget: 2000, simple: true },
      'simple-little-left': { label: 'Осталось мало', total: 1890, budget: 2000, simple: true },
      'simple-exact': { label: 'Ровно в сумму', total: 2000, budget: 2000, simple: true },
      'simple-not-enough': { label: 'Не хватает', total: 2380, budget: 2000, simple: true },
    },
  },
]
const ORDER = GROUPS.flatMap((g) => Object.keys(g.states))
const ALL: Record<string, Fixture> = Object.assign({}, ...GROUPS.map((g) => g.states))

function go(key: string) {
  const y = window.scrollY
  window.location.hash = `#/states/money-meter?__state=${key}`
  requestAnimationFrame(() => window.scrollTo(0, y))
}

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3v4a3 3 0 0 0 3 3h7" />
      <path d="m10 7 3 3-3 3" />
    </svg>
  )
}

export function StatesPage() {
  const raw = parseHash(window.location.hash).query.get('__state') ?? ''
  const current = ALL[raw] ? raw : ORDER[0]!
  const f = ALL[current]!

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      const i = ORDER.indexOf(current)
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(ORDER[(i + 1) % ORDER.length]!)
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft')
        go(ORDER[(i - 1 + ORDER.length) % ORDER.length]!)
      else if (e.code === 'KeyH') document.documentElement.classList.toggle('state-switcher-hidden')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    document
      .querySelector('.state-switcher [aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest' })
    return () => window.removeEventListener('keydown', onKey)
  }, [current])

  const base = initialState()
  return (
    <div className="state-page">
      <div className="state-layout">
        <nav className="state-switcher" aria-label="Состояния">
          {GROUPS.map((g) => (
            <div
              key={g.id}
              className="state-switcher-group"
              role="group"
              aria-labelledby={`states-${g.id}`}
            >
              <span className="state-switcher-heading" id={`states-${g.id}`}>
                <Arrow />
                {g.title}
              </span>
              {Object.entries(g.states).map(([key, s]) => (
                <button
                  key={key}
                  type="button"
                  data-state={key}
                  aria-pressed={key === current}
                  onClick={() => go(key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="state-switcher-select">
          <select aria-label="Состояние" value={current} onChange={(e) => go(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.id} label={g.title}>
                {Object.entries(g.states).map(([key, s]) => (
                  <option key={key} value={key}>
                    {s.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </div>
        <div className="state-stage">
          {/* Свой StoreProvider без сохранения: «без рублей» из фикстуры не попадёт в ваши настройки. */}
          <StoreProvider
            key={current}
            persist={false}
            initial={{ ...base, settings: { ...base.settings, simpleMoney: f.simple } }}
          >
            <MoneyMeter total={f.total} budget={f.budget} />
          </StoreProvider>
        </div>
      </div>
    </div>
  )
}
