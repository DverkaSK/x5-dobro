import { catalog, imgUrl, t } from '../data'
import { formatRub } from '../domain/budget'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { IconPrint } from '../ui/Icons'
import { usePlan } from '../usePlan'

/** Печатная версия: список с картинками и квадратами для галочек, карточка кассира, шаги кассы. */
export function Print() {
  const { state } = useStore()
  const { plan, settings } = state
  const { trips, total } = usePlan()
  const chain = catalog.chains.chains.find((c) => c.id === plan.chain)
  const partial = chain?.partial ?? true

  return (
    <Screen
      tabs={false}
      title={t('print.title')}
      back="#/curator"
      curator
      action={
        <button type="button" className="btn btn-curator btn-big" onClick={() => window.print()}>
          <IconPrint />
          {t('print.do')}
        </button>
      }
    >
      <section className="print-sheet">
        <p className="note">{t('print.check')}</p>
        {trips.map((trip, i) => (
          <div key={i}>
            {trips.length > 1 && <h2>{t('trips.trip', { n: i + 1 })}</h2>}
            <ul className="product-list" data-testid="print-list">
              {trip.map((l) => {
                const p = catalog.productById.get(l.product)!
                return (
                  <li
                    key={l.product}
                    className="product-row"
                    style={{ ['--dept' as string]: `var(--dept-${p.dept})` }}
                  >
                    <span className="thumb">
                      <img src={imgUrl.product(p)} alt="" width={56} height={56} />
                    </span>
                    <div className="info">
                      <div className="name">{p.name}</div>
                      <div className="pack">
                        {l.qty} × {p.pack}. {catalog.deptById.get(p.dept)?.name}
                      </div>
                    </div>
                    <span
                      className="print-box"
                      aria-hidden="true"
                      style={{
                        width: '1.6rem',
                        height: '1.6rem',
                        border: '3px solid var(--ink)',
                        borderRadius: 4,
                      }}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {plan.budget && !settings.simpleMoney && (
          <p>
            <strong>
              {t('print.total', { total: formatRub(total), budget: formatRub(plan.budget) })}
            </strong>
          </p>
        )}
      </section>

      <section className="print-sheet">
        <h2>{t('print.cashier')}</h2>
        <div className="card" style={{ border: '3px solid var(--ink)' }}>
          <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>{t('checkout.card')}</p>
          <p>{partial ? t('checkout.card.partial') : t('checkout.card.whole')}</p>
        </div>
        <h2>{t('print.steps')}</h2>
        <ol className="steps">
          <li>{t('checkout.step1')}</li>
          <li>{t('checkout.step2')}</li>
          <li>{t('checkout.step3')}</li>
          <li>{t('checkout.step4')}</li>
          <li>{partial ? t('checkout.step5.partial') : t('checkout.step5.whole')}</li>
        </ol>
        {chain && (
          <p>
            {t('checkout.refused')}: {chain.hotline}
          </p>
        )}
      </section>
    </Screen>
  )
}
