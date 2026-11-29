import { catalog, t } from '../data'
import { budgetState, formatRub } from '../domain/budget'
import { useStore } from '../state'
import { IconAlert, IconCheck } from './Icons'
import { ListenButton } from './ListenButton'
import { spokenRub } from '../a11y/spoken'

/** Главная фраза о деньгах: «Хватает. Останется 880 ₽». */
export function moneyHeadline(
  total: number,
  budget: number,
  simple: boolean,
  rub: (n: number) => string = formatRub,
): string {
  const s = budgetState(total, budget)
  if (simple)
    return t(s.left === 0 && s.total > 0 ? 'money.simple.exact' : `money.simple.${s.status}`)
  if (s.status === 'over') return t('money.over', { over: rub(-s.left) })
  // Ровно в сумму: «останется мало: 0 ₽» звучит как ошибка, говорим прямо.
  if (s.left === 0 && s.total > 0) return t('money.exact')
  return t(`money.${s.status}`, { left: rub(s.left) })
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
      <div className="money-top">
        <span className="money-icon" aria-hidden="true">
          {s.status === 'ok' ? <IconCheck /> : <IconAlert />}
        </span>
        <p className="headline">{moneyHeadline(total, budget, simple)}</p>
        <ListenButton
          compact
          text={`${moneyHeadline(total, budget, simple, spokenRub)}.`}
          label={t('money.listen')}
        />
      </div>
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
        <p className="note money-source">
          {t('money.prices', {
            source: catalog.pricesMeta.source,
            month: catalog.pricesMeta.month,
          })}
        </p>
      )}
    </section>
  )
}
