import { catalog, t } from '../data'
import { budgetState, formatRub } from '../domain/budget'
import { useStore } from '../state'

/** Главная фраза о деньгах: «Хватает. Останется 880 ₽». */
export function moneyHeadline(total: number, budget: number, simple: boolean): string {
  const s = budgetState(total, budget)
  if (simple) return t(`money.simple.${s.status}`)
  if (s.status === 'over') return t('money.over', { over: formatRub(-s.left) })
  return t(`money.${s.status}`, { left: formatRub(s.left) })
}

/** Наглядный остаток денег: фраза, шкала, суммы. */
export function MoneyMeter({
  total,
  budget,
  showSource = true,
}: {
  total: number
  budget: number
  showSource?: boolean
}) {
  const { state } = useStore()
  const simple = state.settings.simpleMoney
  const s = budgetState(total, budget)
  const width = Math.min(100, Math.round(s.share * 100))
  return (
    <section className={`money ${s.status === 'ok' ? '' : s.status}`} aria-live="polite">
      <p className="headline">{moneyHeadline(total, budget, simple)}</p>
      <div
        className="meter"
        role="meter"
        aria-label={t('money.budget', { budget: formatRub(budget) })}
        aria-valuemin={0}
        aria-valuemax={budget}
        aria-valuenow={Math.min(total, budget)}
        aria-valuetext={moneyHeadline(total, budget, simple)}
      >
        <span style={{ width: `${width}%` }} />
      </div>
      {!simple && (
        <div className="numbers">
          <span>{t('money.total', { total: formatRub(total) })}</span>
          <span>{t('money.budget', { budget: formatRub(budget) })}</span>
        </div>
      )}
      {showSource && !simple && (
        <p className="note" style={{ margin: '0.5rem 0 0' }}>
          {t('money.prices', {
            source: catalog.pricesMeta.source,
            month: catalog.pricesMeta.month,
          })}
        </p>
      )}
    </section>
  )
}
