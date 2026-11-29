import { useMemo, useState } from 'react'
import { Button } from 'react-aria-components'
import { Tip } from '../ui/Controls'
import { t } from '../data'
import {
  HELP_LABEL,
  inPeriod,
  report,
  STEP_LABEL,
  STEPS,
  toCsv,
  type DiaryEntry,
} from '../domain/diary'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { DateField } from '../ui/DateField'
import { IconBook, IconDownload, IconPrint, IconUndo, IconX } from '../ui/Icons'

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
  const [removed, setRemoved] = useState<{ index: number; entry: DiaryEntry } | null>(null)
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
      <p className="lead no-print">{t('diary.intro')}</p>

      {state.diary.length === 0 ? (
        <section className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            <IconBook />
          </span>
          <p>{t('diary.empty')}</p>
        </section>
      ) : (
        <>
          <section className="card no-print" aria-labelledby="period">
            <h2 id="period">{t('report.period')}</h2>
            <div className="period-grid">
              <DateField
                label={t('report.from')}
                value={from}
                onChange={(v) => setPeriod([v, to])}
              />
              <DateField label={t('report.to')} value={to} onChange={(v) => setPeriod([from, v])} />
            </div>
            <label className="field">
              {t('report.name')}
              <input
                type="text"
                name="report-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </label>
          </section>

          <section aria-labelledby="report" data-testid="report">
            <h2 id="report">{t('report.heading')}</h2>
            {name && <p>{t('report.for', { name })}</p>}
            <p className="hint">{t('report.dates', { from: ruDate(from), to: ruDate(to) })}</p>
            <div className="stat-tiles">
              <p className="stat-tile">
                <span className="value" aria-hidden="true">
                  {r.trips}
                </span>
                <span className="label" aria-hidden="true">
                  {t('report.tripsLabel')}
                </span>
                <span className="visually-hidden">{t('report.trips', { n: r.trips })}</span>
              </p>
              <p className="stat-tile">
                <span className="value" aria-hidden="true">
                  {pct(r.selfShare)}
                </span>
                <span className="label" aria-hidden="true">
                  {t('report.selfLabel')}
                </span>
                <span className="visually-hidden">
                  {t('report.selfShare', { share: pct(r.selfShare) })}
                </span>
              </p>
            </div>

            {r.byWeek.length > 0 && (
              <>
                <h3>{t('report.byWeek')}</h3>
                <ul className="week-list card">
                  {r.byWeek.map((w) => (
                    <li key={w.week} className="week-row">
                      <span>
                        {t('report.week', { date: ruDate(w.week) })},{' '}
                        {t('report.weekTrips', { n: w.trips })}
                      </span>
                      <strong>{pct(w.selfShare)}</strong>
                      <div className="meter" aria-label={pct(w.selfShare)} role="img">
                        <span style={{ width: pct(w.selfShare).replace(' ', '') }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h3>{t('report.byStep')}</h3>
            <div className="table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="visually-hidden">{t('report.byStep')}</span>
                    </th>
                    {(['self', 'hint', 'help'] as const).map((h) => (
                      <th key={h} scope="col">
                        {HELP_LABEL[h]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {STEPS.map((s) => (
                    <tr key={s}>
                      <th scope="row">{STEP_LABEL[s]}</th>
                      {(['self', 'hint', 'help'] as const).map((h) => (
                        <td key={h}>{r.byStep[s][h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note">{t('report.note')}</p>
          </section>

          <div className="btn-row no-print">
            <button type="button" className="btn btn-curator" onClick={() => window.print()}>
              <IconPrint />
              {t('report.print')}
            </button>
            <button type="button" className="btn" onClick={download}>
              <IconDownload />
              {t('report.csv')}
            </button>
          </div>

          <div role="status" className="undo-row no-print">
            {removed && (
              <>
                <span>{t('diary.removed')}</span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    dispatch({ type: 'insertDiary', ...removed })
                    setRemoved(null)
                  }}
                >
                  <IconUndo />
                  {t('diary.undo')}
                </button>
              </>
            )}
          </div>

          <ul className="entry-list no-print">
            {state.diary.map((e, i) => (
              <li key={`${e.date}-${i}`} className="entry">
                <div className="entry-head">
                  <strong>{ruDate(e.date)}</strong>
                  <Tip text={t('diary.remove')}>
                    <Button
                      className="btn btn-quiet btn-icon btn-remove"
                      aria-label={t('diary.removeEntry', { date: ruDate(e.date) })}
                      onPress={() => {
                        setRemoved({ index: i, entry: e })
                        dispatch({ type: 'removeDiary', index: i })
                      }}
                    >
                      <IconX />
                    </Button>
                  </Tip>
                </div>
                <ul className="entry-steps">
                  {STEPS.filter((s) => e.steps[s]).map((s) => (
                    <li key={s} className={`h-${e.steps[s]}`}>
                      {STEP_LABEL[s]}: {HELP_LABEL[e.steps[s]!]}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  )
}
