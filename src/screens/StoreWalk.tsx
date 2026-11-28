import { useState } from 'react'
import { catalog, imgUrl, t } from '../data'
import { budgetState, formatRub } from '../domain/budget'
import { total } from '../domain/plan'
import { substitutesFor } from '../domain/walk'
import type { Line } from '../domain/types'
import { href } from '../router'
import { useStore, type Mark } from '../state'
import { deptVar, ProductRow } from '../ui/ProductRow'
import { Screen } from '../ui/Screen'
import { ListenButton } from '../ui/ListenButton'
import { IconCheck, IconQuestion } from '../ui/Icons'
import { usePlan } from '../usePlan'

/** Первый неотмеченный товар начиная с позиции from (по кругу). -1 — всё отмечено. */
export function nextUnmarked(items: Line[], marks: Record<string, Mark>, from: number): number {
  for (let k = 0; k < items.length; k++) {
    const i = (from + k) % items.length
    if (!marks[items[i]!.product]) return i
  }
  return -1
}

function StoreCheck() {
  const { dispatch } = useStore()
  return (
    <Screen
      title={t('shop.checkTitle')}
      speech={`${t('shop.checkTitle')} ${t('shop.checkText')}`}
      back="#/plan"
      action={
        <button
          type="button"
          className="btn btn-primary btn-big"
          onClick={() => dispatch({ type: 'storeChecked' })}
        >
          {t('shop.checkOk')}
        </button>
      }
    >
      <p>{t('shop.checkText')}</p>
      <a className="btn" href={catalog.chains.exceptionsUrl} target="_blank" rel="noopener">
        {t('shop.checkLink')}
      </a>
    </Screen>
  )
}

export function StoreWalk() {
  const { state, dispatch } = useStore()
  const { plan, walk, settings } = state
  const { trips, ready } = usePlan()
  const [showSubs, setShowSubs] = useState(false)
  const [showList, setShowList] = useState(false)

  const tripIndex = Math.min(walk.trip, Math.max(0, trips.length - 1))
  const items = trips[tripIndex] ?? []

  if (!ready || items.length === 0) {
    return (
      <Screen title={t('shop.title')} back="">
        <p>{t('shop.empty')}</p>
        <a className="btn btn-primary" href={href(ready ? 'catalog' : 'plan')}>
          {ready ? t('plan.chooseDishes') : t('plan.title')}
        </a>
      </Screen>
    )
  }
  if (!walk.storeChecked) return <StoreCheck />

  const budgetForTrip =
    (plan.budget ?? 0) - trips.slice(0, tripIndex).reduce((s, tr) => s + total(tr), 0)
  const takenSum = items
    .filter((l) => walk.marks[l.product] === 'taken')
    .reduce((s, l) => s + l.price * l.qty, 0)
  const money = budgetState(takenSum, budgetForTrip)
  const simple = settings.simpleMoney
  const allMarked = items.every((l) => walk.marks[l.product])
  const tripLabel =
    trips.length > 1 ? t('shop.trip', { n: tripIndex + 1, total: trips.length }) : undefined

  if (allMarked) {
    const taken = items.filter((l) => walk.marks[l.product] === 'taken')
    return (
      <Screen
        title={t('shop.done')}
        speech={`${t('shop.done')} ${t('shop.doneTaken', { n: taken.length })}`}
        back=""
        action={
          <a className="btn btn-primary btn-big" href={href('checkout')}>
            {t('shop.toCheckout')}
          </a>
        }
      >
        {tripLabel && <p className="badge">{tripLabel}</p>}
        <ul>
          <li>{t('shop.doneTaken', { n: taken.length })}</li>
          <li>{t('shop.doneSkipped', { n: items.length - taken.length })}</li>
          {!simple && <li>{t('shop.doneSum', { sum: formatRub(takenSum) })}</li>}
        </ul>
        <ul className="product-list">
          {items.map((l) => (
            <ProductRow
              key={l.product}
              productId={l.product}
              muted={walk.marks[l.product] === 'skipped'}
              sub={`${l.qty} × ${catalog.productById.get(l.product)?.pack}`}
              price={walk.marks[l.product] === 'taken' ? <IconCheck /> : '—'}
            />
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            dispatch({ type: 'mark', product: items[items.length - 1]!.product, mark: null })
            dispatch({ type: 'walkIndex', index: items.length - 1 })
          }}
        >
          {t('shop.prev')}
        </button>
      </Screen>
    )
  }

  const index =
    walk.marks[items[walk.index]?.product ?? ''] === undefined && walk.index < items.length
      ? walk.index
      : nextUnmarked(items, walk.marks, walk.index)
  const line = items[index]!
  const p = catalog.productById.get(line.product)!
  const dept = catalog.deptById.get(p.dept)

  const markAndNext = (product: string, mark: Mark, list: Line[] = items) => {
    const marks = { ...walk.marks, [product]: mark }
    dispatch({ type: 'mark', product, mark })
    const at = list.findIndex((l) => l.product === product)
    const next = nextUnmarked(list, marks, at + 1)
    dispatch({ type: 'walkIndex', index: next < 0 ? list.length : next })
    setShowSubs(false)
  }

  const speech = t('shop.speakItem', {
    name: p.name,
    qty: line.qty,
    pack: p.pack,
    dept: dept?.name ?? '',
  })
  const subs = substitutesFor(line, catalog, plan.region)

  return (
    <Screen
      title={t('shop.title')}
      back="#/plan"
      speech={speech}
      action={
        showSubs ? undefined : (
          <div
            className="btn-row"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}
          >
            <button type="button" className="btn btn-big" onClick={() => setShowSubs(true)}>
              <IconQuestion />
              {t('shop.notFound')}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-big"
              onClick={() => markAndNext(line.product, 'taken')}
            >
              <IconCheck />
              {t('shop.taken')}
            </button>
          </div>
        )
      }
    >
      {tripLabel && <p className="badge">{tripLabel}</p>}

      <ol
        className="progress-dots"
        aria-label={t('shop.step', { n: index + 1, total: items.length })}
      >
        {items.map((l, i) => (
          <li
            key={l.product}
            className={[
              walk.marks[l.product] === 'taken' ? 'done' : '',
              walk.marks[l.product] === 'skipped' ? 'skipped' : '',
              i === index ? 'current' : '',
            ].join(' ')}
          />
        ))}
      </ol>

      <article aria-labelledby="item-name" style={deptVar(p)}>
        <div className="aisle-sign">
          <span>{dept?.name}</span>
          <span className="step">{t('shop.step', { n: index + 1, total: items.length })}</span>
        </div>
        <div className="aisle-card">
          <img src={imgUrl.product(p)} alt="" width={208} height={208} />
          <p className="product-name" id="item-name">
            {p.name}
          </p>
          <p className="take">
            {t('shop.take')} <strong>{t('shop.packs', { qty: line.qty, pack: p.pack })}</strong>
          </p>
          {!simple && (
            <p className="note">{t('shop.price', { price: formatRub(line.price * line.qty) })}</p>
          )}
          <ListenButton text={speech} />
        </div>
      </article>

      <section className={`money ${money.status === 'ok' ? '' : money.status}`} aria-live="polite">
        <p className="headline" style={{ fontSize: '1.05rem' }}>
          {simple
            ? t(`money.simple.${money.status}`)
            : money.status === 'over'
              ? t('shop.moneyOver', { over: formatRub(-money.left) })
              : money.status === 'warn'
                ? t('shop.moneyWarn', { left: formatRub(money.left) })
                : t('shop.money', { sum: formatRub(takenSum), left: formatRub(money.left) })}
        </p>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${Math.min(100, Math.round(money.share * 100))}%` }} />
        </div>
      </section>

      {showSubs && (
        <section className="card" aria-labelledby="subs" data-testid="subs">
          <h2 id="subs">{t('shop.subsTitle')}</h2>
          {subs.length ? (
            <>
              <p>{t('shop.subsHint')}</p>
              <ul className="product-list">
                {subs.map((s) => (
                  <ProductRow
                    key={s.product}
                    productId={s.product}
                    price={
                      simple
                        ? undefined
                        : s.diff > 0
                          ? t('shop.subsDiffMore', { diff: formatRub(s.diff) })
                          : s.diff < 0
                            ? t('shop.subsDiffLess', { diff: formatRub(-s.diff) })
                            : t('shop.subsDiffSame')
                    }
                  >
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        dispatch({ type: 'substitute', from: line.product, to: s.product })
                        // Замена встаёт на место исходного товара и сразу считается взятой.
                        const list = items.map((l) =>
                          l.product === line.product ? { ...l, product: s.product } : l,
                        )
                        markAndNext(s.product, 'taken', list)
                      }}
                    >
                      {t('shop.take.this')}
                    </button>
                  </ProductRow>
                ))}
              </ul>
            </>
          ) : (
            <p>{t('shop.noSubs')}</p>
          )}
          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={() => markAndNext(line.product, 'skipped')}
            >
              {t('shop.skip')}
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setShowSubs(false)}>
              {t('nav.back')}
            </button>
          </div>
        </section>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn"
          disabled={index === 0}
          onClick={() => {
            const prev = index - 1
            dispatch({ type: 'mark', product: items[prev]!.product, mark: null })
            dispatch({ type: 'walkIndex', index: prev })
          }}
        >
          {t('shop.prev')}
        </button>
        <button
          type="button"
          className="btn"
          aria-expanded={showList}
          onClick={() => setShowList((v) => !v)}
        >
          {t('shop.allList')}
        </button>
      </div>

      {showList && (
        <ul className="product-list" style={{ marginTop: '1rem' }}>
          {items.map((l) => (
            <ProductRow
              key={l.product}
              productId={l.product}
              muted={!!walk.marks[l.product]}
              sub={`${l.qty} × ${catalog.productById.get(l.product)?.pack}`}
              price={
                walk.marks[l.product] === 'taken' ? (
                  <IconCheck />
                ) : walk.marks[l.product] === 'skipped' ? (
                  '—'
                ) : (
                  ''
                )
              }
            />
          ))}
        </ul>
      )}
    </Screen>
  )
}
