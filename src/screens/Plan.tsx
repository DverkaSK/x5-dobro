import { lazy, memo, Suspense, useEffect, useState } from 'react'
import { Button, Disclosure, DisclosurePanel, Heading } from 'react-aria-components'
import { catalog, t } from '../data'
import { formatRub, perekrestokLeftover, suggestAdditions, suggestRemovals } from '../domain/budget'
import { total } from '../domain/plan'
import type { Line } from '../domain/types'
import { href } from '../router'
import { useDispatch, useStore } from '../state'
import { MoneyMeter } from '../ui/Money'
import { ProductRow } from '../ui/ProductRow'
import { AddProducts } from '../ui/AddProducts'
import { Screen } from '../ui/Screen'
import { Stepper } from '../ui/Stepper'
import { ChoiceGroup } from '../ui/Controls'
import {
  IconAlert,
  IconChevron,
  IconStore,
  IconCart,
  IconCheck,
  IconList,
  IconMove,
  IconPlus,
  IconUndo,
  IconWallet,
  IconTrash,
} from '../ui/Icons'
import { usePlan } from '../usePlan'

/** Сколько держится «Убрали: … Вернуть». */
const UNDO_MS = 8000

/** Дерево «поход → продукты» нужно только при нескольких походах — грузим отдельно. */
const TripTree = lazy(() => import('../ui/TripTree'))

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
      <section className="cert-card" aria-label={t('plan.setup')}>
        <span className="cert-icon" aria-hidden="true">
          <IconWallet />
        </span>
        <p className="cert-text">
          <span className="cert-label">{t('plan.cert')}</span>
          <strong>
            {chain?.name}, {formatRub(plan.budget ?? 0)}
          </strong>
          <span className="cert-region">{region?.name}</span>
        </p>
        <button type="button" className="btn btn-on-dark" onClick={() => setEditing(true)}>
          {t('plan.change')}
        </button>
      </section>
    )
  }
  return (
    <section className="card setup-card" aria-labelledby="setup">
      <h2 id="setup">{t('plan.setup')}</h2>

      <h3 id="chain">{t('plan.chain')}</h3>
      <ChoiceGroup
        labelledBy="chain"
        value={plan.chain}
        options={catalog.chains.chains.map((c) => ({ value: c.id, label: c.name }))}
        onChange={(chain) => dispatch({ type: 'setChain', chain })}
      />
      {plan.chain && (
        <p className="hint">
          {plan.chain === '5ka' ? t('plan.chain.partial') : t('plan.chain.whole')}
        </p>
      )}

      <h3 id="budget">{t('plan.budget')}</h3>
      <ChoiceGroup<string>
        labelledBy="budget"
        value={
          showOwn
            ? 'own'
            : plan.budget !== null && nominals.includes(plan.budget)
              ? String(plan.budget)
              : null
        }
        options={[
          ...nominals.map((n) => ({ value: String(n), label: formatRub(n) })),
          { value: 'own', label: t('plan.budget.own') },
        ]}
        onChange={(v) => {
          if (v === 'own') {
            setShowOwn(true)
            return
          }
          setShowOwn(false)
          dispatch({ type: 'setBudget', budget: Number(v) })
        }}
      />
      {showOwn && (
        <label className="field">
          {t('plan.budget.ownLabel')}
          <input
            type="number"
            inputMode="numeric"
            name="certificate-amount"
            autoComplete="off"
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
      {configured && (
        <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
          <IconCheck />
          {t('plan.setupDone')}
        </button>
      )}
    </section>
  )
}

function dishNames(ids: string[]): string {
  return ids.map((id) => catalog.dishById.get(id)?.name ?? id).join(', ')
}

const LineRow = memo(
  function LineRow({ line, simple }: { line: Line; simple: boolean }) {
    const dispatch = useDispatch()
    const original = line.replaces ? catalog.productById.get(line.replaces) : undefined
    const p = catalog.productById.get(line.product)
    return (
      <ProductRow
        productId={line.product}
        sub={`${line.qty} × ${p?.pack}`}
        note={
          original
            ? t('plan.replaces', { name: original.name })
            : line.dishes.length
              ? t('plan.forDishes', { dishes: dishNames(line.dishes) })
              : t('plan.added')
        }
        price={simple ? undefined : formatRub(line.price * line.qty)}
      >
        <Stepper
          value={line.qty}
          min={0}
          label={t('plan.qtyLabel', { qty: line.qty })}
          labelLess={`${t('plan.less')}: ${p?.name}`}
          labelMore={`${t('plan.more')}: ${p?.name}`}
          onChange={(qty) => dispatch({ type: 'setQty', product: line.product, qty })}
        />
        <button
          type="button"
          className="btn btn-quiet btn-remove"
          aria-label={`${t('plan.remove')}: ${p?.name}`}
          onClick={() => dispatch({ type: 'remove', product: line.replaces ?? line.product })}
        >
          <IconTrash />
          <span aria-hidden="true">{t('plan.remove')}</span>
        </button>
      </ProductRow>
    )
  },
  // Строки сравниваем по содержимому: список пересобирается при каждом изменении.
  (a, b) =>
    a.simple === b.simple &&
    a.line.product === b.line.product &&
    a.line.qty === b.line.qty &&
    a.line.price === b.line.price &&
    a.line.replaces === b.line.replaces &&
    a.line.dishes.join() === b.line.dishes.join(),
)

/** Товары по отделам: каждый отдел — станция своей цветной линии. */
function DeptRoute({ lines, simple }: { lines: Line[]; simple: boolean }) {
  const groups: { dept: string; lines: Line[] }[] = []
  for (const l of lines) {
    const dept = catalog.productById.get(l.product)?.dept ?? ''
    const last = groups[groups.length - 1]
    if (last && last.dept === dept) last.lines.push(l)
    else groups.push({ dept, lines: [l] })
  }
  return (
    <ol className="dept-route">
      {groups.map((g, i) => (
        <li
          key={g.dept + i}
          className="dept-stop"
          style={{ ['--dept' as string]: `var(--dept-${g.dept})` }}
        >
          <h3 className="dept-head">
            <span className="dept-name">{catalog.deptById.get(g.dept)?.name}</span>
            <span className="pill">{g.lines.length}</span>
          </h3>
          <ul className="product-list">
            {g.lines.map((l) => (
              <LineRow key={l.product} line={l} simple={simple} />
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

export function Plan() {
  const { state, dispatch } = useStore()
  const { plan, settings } = state
  const { lines, total: sum, ready, budget, trips } = usePlan()
  const simple = settings.simpleMoney
  const perek = ready ? perekrestokLeftover(plan.chain, sum, plan.budget ?? 0) : null
  const removals = ready && budget.status === 'over' ? suggestRemovals(lines, -budget.left) : []
  const additions =
    ready && budget.left > 0 ? suggestAdditions(catalog, plan.region, lines, budget.left, 4) : []

  const aside = (
    <>
      <PlanSetup />
      {lines.length > 0 && (
        <>
          {ready && <MoneyMeter total={sum} budget={plan.budget ?? 0} />}

          {removals.length > 0 && (
            <section className="callout danger" aria-live="polite">
              <p className="callout-title">
                <IconAlert />
                {t('money.overHint')}
              </p>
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
        </>
      )}
    </>
  )

  // Магазин и походы — решения «до похода»: на телефоне они под списком, на компьютере — в колонке.
  const asideTail =
    lines.length > 0 ? (
      <>
        <a className="store-pick" href={href('stores')}>
          <span className="row-icon" aria-hidden="true">
            <IconStore />
          </span>
          <span>
            <strong>{t('stores.where')}</strong>
            <small>
              {state.store
                ? `${catalog.chains.chains.find((c) => c.id === state.store?.chain)?.name}, ${state.store.address}`
                : t('stores.whereEmpty')}
            </small>
          </span>
          <IconChevron />
        </a>
        {plan.chain === '5ka' && lines.length > 1 && (
          <section className="card" aria-labelledby="trips">
            <h2 id="trips">{t('trips.title')}</h2>
            <p className="hint">{t('trips.hint')}</p>
            <ChoiceGroup
              labelledBy="trips"
              className="segmented"
              itemClassName="chip"
              value={plan.trips}
              options={[1, 2, 3].map((n) => ({
                value: n,
                label: n === 1 ? t('trips.one') : t('trips.n', { n }),
              }))}
              onChange={(trips) => dispatch({ type: 'setTrips', trips })}
            />
            {plan.trips > 1 && (
              // Список уже разложен по походам сам. Переложить вручную — по желанию, поэтому свёрнуто.
              <Disclosure className="trip-tree-block">
                <Heading level={3}>
                  <Button slot="trigger" className="btn btn-secondary disclosure-trigger">
                    <IconMove />
                    {t('trips.treeTitle')}
                  </Button>
                </Heading>
                <DisclosurePanel>
                  <p className="hint">{t('trips.treeHint')}</p>
                  <Suspense fallback={null}>
                    <TripTree />
                  </Suspense>
                </DisclosurePanel>
              </Disclosure>
            )}
          </section>
        )}
      </>
    ) : undefined

  // Только что убрали — «Вернуть» сразу под рукой на несколько секунд (на случай промаха), потом плашка уходит сама.
  const undoProduct = state.lastRemoved && catalog.productById.get(state.lastRemoved.product)
  useEffect(() => {
    if (!state.lastRemoved) return
    const id = window.setTimeout(() => dispatch({ type: 'dismissUndo' }), UNDO_MS)
    return () => window.clearTimeout(id)
  }, [state.lastRemoved, dispatch])
  const undoBar = undoProduct && (
    <div className="undo-bar" role="status">
      <span>{t('plan.removedOne', { name: undoProduct.name })}</span>
      <button
        type="button"
        className="btn btn-secondary btn-undo"
        onClick={() => dispatch({ type: 'undoRemove' })}
      >
        <IconUndo />
        {t('plan.restore')}
      </button>
    </div>
  )

  return (
    <Screen
      aside={aside}
      asideTail={asideTail}
      asideAfter={lines.length === 0}
      title={t('plan.title')}
      action={
        lines.length > 0 ? (
          <>
            {undoBar}
            {ready ? (
              <a className="btn btn-primary btn-big" href={href('shop')}>
                <IconCart />
                {t('plan.toShop')}
              </a>
            ) : (
              <p className="callout callout-tight">{t('plan.needSetup')}</p>
            )}
          </>
        ) : undefined
      }
    >
      {lines.length === 0 ? (
        <>
          {undoBar}
          <section className="empty-state">
            <span className="empty-icon" aria-hidden="true">
              <IconList />
            </span>
            <p>{t('plan.empty')}</p>
            <a className="btn btn-primary" href={href('catalog')}>
              {t('plan.chooseDishes')}
            </a>
          </section>
        </>
      ) : (
        <>
          <div className="section-head">
            <h2>{t('plan.products')}</h2>
            <span className="pill">{t('plan.items', { n: lines.length })}</span>
          </div>
          {trips.map((trip, i) => {
            const before = trips.slice(0, i).reduce((s, tr) => s + total(tr), 0)
            const tripSum = total(trip)
            return (
              <section
                key={i}
                className="trip"
                aria-label={trips.length > 1 ? t('trips.trip', { n: i + 1 }) : undefined}
              >
                {trips.length > 1 && (
                  <div className="trip-head">
                    <h3>{t('trips.trip', { n: i + 1 })}</h3>
                    {ready && !simple && (
                      <p className="note">
                        {t('trips.sum', {
                          sum: formatRub(tripSum),
                          left: formatRub((plan.budget ?? 0) - before - tripSum),
                        })}
                      </p>
                    )}
                  </div>
                )}
                <DeptRoute lines={trip} simple={simple} />
              </section>
            )
          })}

          {additions.length > 0 && (
            <section className="card suggest-card" aria-labelledby="suggest">
              <h2 id="suggest">{t('money.suggest')}</h2>
              <p className="hint">{t('money.suggestHint')}</p>
              <ul className="product-list">
                {additions.map((a) => (
                  <SuggestRow key={a.product} product={a.product} price={a.price} simple={simple} />
                ))}
              </ul>
            </section>
          )}

          <AddProducts />
        </>
      )}
    </Screen>
  )
}

/** Подсказка «что добавить». memo: меняется количество другого товара — строка не перерисовывается. */
const SuggestRow = memo(function SuggestRow({
  product,
  price,
  simple,
}: {
  product: string
  price: number
  simple: boolean
}) {
  const dispatch = useDispatch()
  const p = catalog.productById.get(product)
  return (
    <ProductRow
      productId={product}
      sub={simple ? p?.pack : `${p?.pack}, ${formatRub(price)}`}
      side={
        <button
          type="button"
          className="btn btn-secondary btn-add"
          aria-label={`${t('plan.add')}: ${p?.name}`}
          onClick={() => dispatch({ type: 'addExtra', product })}
        >
          <IconPlus />
          <span aria-hidden="true">{t('plan.add')}</span>
        </button>
      }
    />
  )
})
