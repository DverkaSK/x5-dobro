import { useMemo, useState } from 'react'
import { t } from '../data'
import { HELP_LABEL, inPeriod, report, STEP_LABEL, STEPS, toCsv } from '../domain/diary'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { IconPrint } from '../ui/Icons'

const pct = (x: number) => `${Math.round(x * 100)} %`
const ruDate = (iso: string) => iso.split('-').reverse().join('.')

function monthBounds(d = new Date()): [string, string] {
  const from = new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1))
  const to = new Date(Date.UTC(d.getFullYear(), d.getMonth() + 1, 0))
  return [from.toISOString().slice(0, 10), to.toISOString().slice(0, 10)]
}

export function Diary() {
  const { state, dispatch } = useStore()
  const [[from, to], setPeriod] = useState(monthBounds)
  // Имя только для печати: не сохраняется ни в хранилище, ни в ссылке.
  const [name, setName] = useState('')
  const entries = useMemo(() => inPeriod(state.diary, from, to), [state.diary, from, to])
  const r = report(entries)

  const download = () => {
    const blob = new Blob([toCsv(entries)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dnevnik-${from}-${to}.csv`
    document.body.append(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <Screen title={t('diary.title')} back="" curator>
      <p className="no-print">{t('diary.intro')}</p>

      {state.diary.length === 0 ? (
        <p className="callout">{t('diary.empty')}</p>
      ) : (
        <>
          <section className="card no-print" aria-labelledby="period">
            <h2 id="period">{t('report.period')}</h2>
            <div className="btn-row">
              <label className="field">
                {t('report.from')}
                <input type="date" value={from} onChange={(e) => setPeriod([e.target.value, to])} />
              </label>
              <label className="field">
                {t('report.to')}
                <input type="date" value={to} onChange={(e) => setPeriod([from, e.target.value])} />
              </label>
            </div>
            <label className="field">
              {t('report.name')}
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </label>
          </section>

          <section aria-labelledby="report" data-testid="report">
            <h2 id="report">{t('report.heading')}</h2>
            {name && <p>{t('report.for', { name })}</p>}
            <p>{t('report.dates', { from: ruDate(from), to: ruDate(to) })}</p>
            <p>
              <strong>{t('report.trips', { n: r.trips })}</strong>
              <br />
              <strong>{t('report.selfShare', { share: pct(r.selfShare) })}</strong>
            </p>

            {r.byWeek.length > 0 && (
              <>
                <h3>{t('report.byWeek')}</h3>
                <ul className="product-list">
                  {r.byWeek.map((w) => (
                    <li key={w.week} className="card" style={{ padding: '0.6rem 0.8rem' }}>
                      <div>
                        {t('report.week', { date: ruDate(w.week) })},{' '}
                        {t('report.weekTrips', { n: w.trips })}
                      </div>
                      <div
                        className="meter"
                        aria-label={pct(w.selfShare)}
                        role="img"
                        style={{ marginTop: '0.3rem' }}
                      >
                        <span style={{ width: pct(w.selfShare).replace(' ', '') }} />
                      </div>
                      <div className="note">{pct(w.selfShare)}</div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h3>{t('report.byStep')}</h3>
            <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1rem' }}>
              <thead>
                <tr>
                  <th scope="col" style={{ textAlign: 'left' }} />
                  {(['self', 'hint', 'help'] as const).map((h) => (
                    <th key={h} scope="col" style={{ textAlign: 'right', padding: '0.3rem' }}>
                      {HELP_LABEL[h]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STEPS.map((s) => (
                  <tr key={s} style={{ borderTop: '1px solid var(--line)' }}>
                    <th
                      scope="row"
                      style={{ textAlign: 'left', padding: '0.3rem', fontWeight: 600 }}
                    >
                      {STEP_LABEL[s]}
                    </th>
                    {(['self', 'hint', 'help'] as const).map((h) => (
                      <td key={h} style={{ textAlign: 'right', padding: '0.3rem' }}>
                        {r.byStep[s][h]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note">{t('report.note')}</p>
          </section>

          <div className="btn-row no-print">
            <button type="button" className="btn btn-curator" onClick={() => window.print()}>
              <IconPrint />
              {t('report.print')}
            </button>
            <button type="button" className="btn" onClick={download}>
              {t('report.csv')}
            </button>
          </div>

          <ul className="product-list no-print" style={{ marginTop: '1.5rem' }}>
            {state.diary.map((e, i) => (
              <li key={`${e.date}-${i}`} className="card">
                <strong>{ruDate(e.date)}</strong>
                <ul>
                  {STEPS.filter((s) => e.steps[s]).map((s) => (
                    <li key={s}>
                      {STEP_LABEL[s]}: {HELP_LABEL[e.steps[s]!]}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => dispatch({ type: 'removeDiary', index: i })}
                >
                  {t('diary.remove')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  )
}
