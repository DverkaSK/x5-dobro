import { useMemo } from 'react'
import { catalog, t } from '../data'
import { formatRub } from '../domain/budget'
import { decodePlan } from '../domain/codec'
import { href } from '../router'
import { useStore } from '../state'
import { ProductRow } from '../ui/ProductRow'
import { Screen } from '../ui/Screen'
import { IconCart } from '../ui/Icons'
import { derivePlan } from '../usePlan'

/** Открытие плана по ссылке куратора: #/p/<код>. */
export function PlanImport({ code }: { code: string }) {
  const { dispatch } = useStore()
  const plan = useMemo(() => decodePlan(code), [code])
  if (!plan) {
    return (
      <Screen narrow title={t('import.title')} back="" tabs={false}>
        <p className="callout danger" role="alert">
          {t('import.broken')}
        </p>
      </Screen>
    )
  }
  // Регион из ссылки может отсутствовать в данных — тогда цены по России.
  const safePlan = catalog.regions.some((r) => r.id === plan.region)
    ? plan
    : { ...plan, region: catalog.pricesMeta.defaultRegion }
  const { lines } = derivePlan(safePlan)
  const apply = (to: string) => {
    dispatch({ type: 'replacePlan', plan: safePlan })
    window.location.hash = href(to)
  }
  return (
    <Screen
      narrow
      tabs={false}
      title={t('import.title')}
      back=""
      action={
        <button type="button" className="btn btn-primary btn-big" onClick={() => apply('shop')}>
          <IconCart />
          {t('import.shop')}
        </button>
      }
    >
      <p className="lead">
        {t('import.summary', { items: lines.length, budget: formatRub(safePlan.budget ?? 0) })}
      </p>
      <ul className="product-list">
        {lines.map((l) => (
          <ProductRow
            key={l.product}
            productId={l.product}
            sub={`${l.qty} × ${catalog.productById.get(l.product)?.pack}`}
          />
        ))}
      </ul>
      <button type="button" className="btn btn-secondary" onClick={() => apply('plan')}>
        {t('import.view')}
      </button>
    </Screen>
  )
}
