import { useState } from 'react'
import { catalog, t } from '../data'
import { formatRub, perekrestokLeftover, suggestAdditions, suggestRemovals } from '../domain/budget'
import { total } from '../domain/plan'
import type { Line } from '../domain/types'
import { href } from '../router'
import { useStore } from '../state'
import { moneyHeadline, MoneyMeter } from '../ui/Money'
import { ProductRow } from '../ui/ProductRow'
import { Screen } from '../ui/Screen'
import { usePlan } from '../usePlan'

export function PlanSetup() {
  const { state, dispatch } = useStore()
  const { plan } = state
  const nominals = catalog.chains.nominals
  const own = plan.budget !== null && !nominals.includes(plan.budget)
  const [showOwn, setShowOwn] = useState(own)
  const configured = plan.chain !== null && plan.budget !== null && plan.budget > 0
  const [editing, setEditing] = useState(!configured)
  if (configured && !editing) {
    const chain = catalog.chains.chains.find((c) => c.id === plan.chain)
    const region = catalog.regions.find((r) => r.id === plan.region)
    return (
      <section className="card setup-summary" aria-label={t('plan.setup')}>
        <p style={{ margin: 0 }}>
          <strong>
            {chain?.name}, {formatRub(plan.budget ?? 0)}
          </strong>
          <br />
          <span className="note">{region?.name}</span>
        </p>
        <button type="button" className="btn" onClick={() => setEditing(true)}>
          {t('plan.change')}
        </button>
      </section>
    )
  }
  return (
    <section className="card" aria-labelledby="setup">
      <h2 id="setup">{t('plan.setup')}</h2>

      <h3 id="chain">{t('plan.chain')}</h3>
      <div className="chips" role="radiogroup" aria-labelledby="chain">
        {catalog.chains.chains.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            className="chip"
            aria-checked={plan.chain === c.id}
            onClick={() => dispatch({ type: 'setChain', chain: c.id })}
          >
            {c.name}
          </button>
        ))}
      </div>
      {plan.chain && (
        <p className="note">
          {plan.chain === '5ka' ? t('plan.chain.partial') : t('plan.chain.whole')}
        </p>
      )}

      <h3 id="budget">{t('plan.budget')}</h3>
      <div className="chips" role="radiogroup" aria-labelledby="budget">
        {nominals.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            className="chip"
            aria-checked={plan.budget === n && !showOwn}
            onClick={() => {
              setShowOwn(false)
              dispatch({ type: 'setBudget', budget: n })
            }}
          >
            {formatRub(n)}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          className="chip"
          aria-checked={showOwn}
          onClick={() => setShowOwn(true)}
        >
          {t('plan.budget.own')}
        </button>
      </div>
      {showOwn && (
        <label className="field">
          {t('plan.budget.ownLabel')}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            step={1}
            value={plan.budget ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value)
              dispatch({ type: 'setBudget', budget: v > 0 ? Math.round(v) : null })
            }}
          />
        </label>
      )}

      <label className="field">
        {t('plan.region')}
        <select
          value={plan.region}
          onChange={(e) => dispatch({ type: 'setRegion', region: e.target.value })}
        >
          {catalog.regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
    </section>
  )
}

function dishNames(ids: string[]): string {
  return ids.map((id) => catalog.dishById.get(id)?.name ?? id).join(', ')
}

function LineRow({ line, simple }: { line: Line; simple: boolean }) {
  const { dispatch } = useStore()
  const original = line.replaces ? catalog.productById.get(line.replaces) : undefined
  const p = catalog.productById.get(line.product)
  return (
    <ProductRow
      productId={line.product}
      sub={
        <>
          {line.qty} × {p?.pack}
          <br />
          {original
            ? t('plan.replaces', { name: original.name })
            : line.dishes.length
              ? t('plan.forDishes', { dishes: dishNames(line.dishes) })
              : t('plan.added')}
        </>
      }
      price={simple ? undefined : formatRub(line.price * line.qty)}
    >
      <div className="qty" role="group" aria-label={t('plan.qtyLabel', { qty: line.qty })}>
        <button
          type="button"
          className="btn"
          aria-label={`${t('plan.less')}: ${p?.name}`}
          onClick={() => dispatch({ type: 'setQty', product: line.product, qty: line.qty - 1 })}
        >
          −
        </button>
        <output>{line.qty}</output>
        <button
          type="button"
          className="btn"
          aria-label={`${t('plan.more')}: ${p?.name}`}
          onClick={() => dispatch({ type: 'setQty', product: line.product, qty: line.qty + 1 })}
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="btn btn-quiet"
        onClick={() => dispatch({ type: 'remove', product: line.replaces ?? line.product })}
      >
        {t('plan.remove')}
        <span className="visually-hidden">: {p?.name}</span>
      </button>
    </ProductRow>
  )
}

function AddProduct() {
  const { dispatch } = useStore()
  const { lines } = usePlan()
  const inList = new Set(lines.map((l) => l.product))
  const options = catalog.products.filter((p) => !inList.has(p.id))
  const [choice, setChoice] = useState('')
  return (
    <section className="card">
      <h2>{t('plan.addProduct')}</h2>
      <label className="field">
        {t('plan.addProductHint')}
        <select
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          data-testid="add-product"
        >
          <option value="">—</option>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}, {p.pack}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn"
        disabled={!choice}
        onClick={() => {
          dispatch({ type: 'addExtra', product: choice })
          setChoice('')
        }}
      >
        {t('plan.add')}
      </button>
    </section>
  )
}

export function Plan() {
  const { state, dispatch } = useStore()
  const { plan, settings } = state
  const { lines, total: sum, ready, budget, trips } = usePlan()
  const simple = settings.simpleMoney
  const removedVisible = plan.removed.filter((id) => catalog.productById.has(id))
  const perek = ready ? perekrestokLeftover(plan.chain, sum, plan.budget ?? 0) : null
  const removals = ready && budget.status === 'over' ? suggestRemovals(lines, -budget.left) : []
  const additions =
    ready && budget.left > 0 ? suggestAdditions(catalog, plan.region, lines, budget.left, 4) : []

  const speech = t('plan.speak', {
    count: lines.length,
    money: ready ? moneyHeadline(sum, plan.budget ?? 0, simple) : t('plan.needSetup'),
  })

  return (
    <Screen
      title={t('plan.title')}
      back=""
      speech={speech}
      action={
        lines.length > 0 ? (
          ready ? (
            <a className="btn btn-primary btn-big" href={href('shop')}>
              {t('plan.toShop')}
            </a>
          ) : (
            <p className="callout" style={{ margin: 0 }}>
              {t('plan.needSetup')}
            </p>
          )
        ) : undefined
      }
    >
      <PlanSetup />

      {lines.length === 0 ? (
        <section className="card">
          <p>{t('plan.empty')}</p>
          <a className="btn btn-primary" href={href('catalog')}>
            {t('plan.chooseDishes')}
          </a>
        </section>
      ) : (
        <>
          {ready && <MoneyMeter total={sum} budget={plan.budget ?? 0} />}

          {removals.length > 0 && (
            <section className="callout danger" aria-live="polite">
              <p>{t('money.overHint')}</p>
              <ul>
                {removals.map((l) => (
                  <li key={l.product}>
                    {catalog.productById.get(l.product)?.name}
                    {!simple && `, ${formatRub(l.price * l.qty)}`}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {perek !== null && (
            <p className="callout" data-testid="perek-hint">
              {t('money.perek', { left: formatRub(perek) })}
            </p>
          )}

          {plan.chain === '5ka' && lines.length > 1 && (
            <section className="card" aria-labelledby="trips">
              <h2 id="trips">{t('trips.title')}</h2>
              <p className="note">{t('trips.hint')}</p>
              <div className="chips" role="radiogroup" aria-labelledby="trips">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    className="chip"
                    aria-checked={plan.trips === n}
                    onClick={() => dispatch({ type: 'setTrips', trips: n })}
                  >
                    {n === 1 ? t('trips.one') : t('trips.n', { n })}
                  </button>
                ))}
              </div>
            </section>
          )}

          <h2>{t('plan.products')}</h2>
          {trips.map((trip, i) => {
            const before = trips.slice(0, i).reduce((s, tr) => s + total(tr), 0)
            const tripSum = total(trip)
            return (
              <section
                key={i}
                aria-label={trips.length > 1 ? t('trips.trip', { n: i + 1 }) : undefined}
              >
                {trips.length > 1 && (
                  <>
                    <h3>{t('trips.trip', { n: i + 1 })}</h3>
                    {ready && !simple && (
                      <p className="note">
                        {t('trips.sum', {
                          sum: formatRub(tripSum),
                          left: formatRub((plan.budget ?? 0) - before - tripSum),
                        })}
                      </p>
                    )}
                  </>
                )}
                <ul className="product-list">
                  {trip.map((l) => (
                    <LineRow key={l.product} line={l} simple={simple} />
                  ))}
                </ul>
              </section>
            )
          })}

          {additions.length > 0 && (
            <section className="card" aria-labelledby="suggest">
              <h2 id="suggest">{t('money.suggest')}</h2>
              <p className="note">{t('money.suggestHint')}</p>
              <ul className="product-list">
                {additions.map((a) => (
                  <ProductRow
                    key={a.product}
                    productId={a.product}
                    price={simple ? undefined : formatRub(a.price)}
                  >
                    <button
                      type="button"
                      className="btn"
                      onClick={() => dispatch({ type: 'addExtra', product: a.product })}
                    >
                      {t('plan.add')}
                      <span className="visually-hidden">
                        : {catalog.productById.get(a.product)?.name}
                      </span>
                    </button>
                  </ProductRow>
                ))}
              </ul>
            </section>
          )}

          {removedVisible.length > 0 && (
            <section className="card">
              <h2>{t('plan.removedTitle')}</h2>
              <ul className="product-list">
                {removedVisible.map((id) => (
                  <ProductRow key={id} productId={id} muted>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => dispatch({ type: 'restore', product: id })}
                    >
                      {t('plan.restore')}
                    </button>
                  </ProductRow>
                ))}
              </ul>
            </section>
          )}

          <AddProduct />
        </>
      )}
    </Screen>
  )
}
