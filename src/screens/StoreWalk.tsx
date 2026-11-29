import { memo, useState } from 'react'
import { catalog, imgUrl, t } from '../data'
import { budgetState, formatRub } from '../domain/budget'
import { total } from '../domain/plan'
import { substitutesFor } from '../domain/walk'
import type { Line } from '../domain/types'
import { href } from '../router'
import { useStore, type Mark } from '../state'
import { deptVar, ProductRow } from '../ui/ProductRow'
import { Screen } from '../ui/Screen'
import { useWide } from '../ui/useWide'
import { ListenButton } from '../ui/ListenButton'
import { spokenItem } from '../a11y/spoken'
import { haptic } from '../telegram'
import { Stores } from './Stores'
import {
  IconBack,
  IconCard,
  IconCart,
  IconCheck,
  IconMinus,
  IconList,
  IconQuestion,
  IconWallet,
} from '../ui/Icons'
import { usePlan } from '../usePlan'

/** Первый неотмеченный товар начиная с позиции from (по кругу). -1 — всё отмечено. */
export function nextUnmarked(items: Line[], marks: Record<string, Mark>, from: number): number {
  for (let k = 0; k < items.length; k++) {
    const i = (from + k) % items.length
    if (!marks[items[i]!.product]) return i
  }
  return -1
}

/** Строка «весь список» с отметкой взято/пропущено. */
/** Строка общего списка в магазине. memo: «Взял» перерисовывает только две строки. */
const WalkRow = memo(function WalkRow({
  product,
  qty,
  mark,
  now,
}: {
  product: string
  qty: number
  mark: Mark | undefined
  now: boolean
}) {
  return (
    <ProductRow
      productId={product}
      muted={!!mark}
      sub={`${qty} × ${catalog.productById.get(product)?.pack}`}
      side={now ? <span className="pill">{t('shop.now')}</span> : markIcon(mark)}
    />
  )
})

function markIcon(mark: Mark | undefined) {
  if (mark === 'taken')
    return (
      <span className="mark mark-taken" role="img" aria-label={t('shop.taken')}>
        <IconCheck />
      </span>
    )
  if (mark === 'skipped')
    return (
      <span className="mark mark-skipped" role="img" aria-label={t('shop.skip')}>
        <IconMinus />
      </span>
    )
  return <span className="mark" />
}

export function StoreWalk() {
  const { state, dispatch } = useStore()
  const { plan, walk, settings } = state
  const { trips, ready } = usePlan()
  const [showSubs, setShowSubs] = useState(false)
  const [showList, setShowList] = useState(false)
  const wide = useWide()

  const tripIndex = Math.min(walk.trip, Math.max(0, trips.length - 1))
  const items = trips[tripIndex] ?? []

  if (!ready || items.length === 0) {
    return (
      <Screen title={t('shop.title')} back="">
        <section className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            <IconCart />
          </span>
          <p>{t('shop.empty')}</p>
          <a className="btn btn-primary" href={href(ready ? 'catalog' : 'plan')}>
            {ready ? t('plan.chooseDishes') : t('plan.title')}
          </a>
        </section>
      </Screen>
    )
  }
  if (!walk.storeChecked) return <Stores mode="shop" back="#/plan" />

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
        narrow
        title={t('shop.done')}
        back=""
        tabs={false}
        eyebrow={tripLabel}
        action={
          <a className="btn btn-primary btn-big" href={href('checkout')}>
            <IconCard />
            {t('shop.toCheckout')}
          </a>
        }
      >
        <div className="celebrate" aria-hidden="true">
          <IconCheck />
        </div>
        <ul className="stat-list">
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
              side={markIcon(walk.marks[l.product])}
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
          <IconBack />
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
  const leftCount = items.filter((l) => !walk.marks[l.product]).length

  const markAndNext = (product: string, mark: Mark, list: Line[] = items) => {
    const marks = { ...walk.marks, [product]: mark }
    dispatch({ type: 'mark', product, mark })
    const at = list.findIndex((l) => l.product === product)
    const next = nextUnmarked(list, marks, at + 1)
    // В Telegram — лёгкая отдача на «Взял», а когда всё собрано — «успех».
    haptic(next < 0 ? 'success' : mark === 'taken' ? 'light' : 'select')
    dispatch({ type: 'walkIndex', index: next < 0 ? list.length : next })
    setShowSubs(false)
  }

  const speech = spokenItem(p.name, p.pack, line.qty, dept?.name)
  const subs = substitutesFor(line, catalog, plan.region)

  /** Ценник «сколько осталось». На телефоне — короткой строкой в нижней панели: виден всегда. */
  const moneyTag = (compact: boolean) => (
    <section
      className={`walk-money${compact ? ' walk-money-compact' : ''} ${money.status === 'ok' ? '' : money.status}`}
      aria-live="polite"
    >
      <span className="walk-money-icon" aria-hidden="true">
        <IconWallet />
      </span>
      <div className="walk-money-body">
        <p className="walk-money-text">
          {simple
            ? t(`money.simple.${money.status}`)
            : money.status === 'over'
              ? t('shop.moneyOver', { over: formatRub(-money.left) })
              : money.status === 'warn'
                ? t('shop.moneyWarn', { left: formatRub(money.left) })
                : compact
                  ? t('shop.moneyShort', { left: formatRub(money.left) })
                  : t('shop.money', { sum: formatRub(takenSum), left: formatRub(money.left) })}
        </p>
        <div className="meter meter-thin" aria-hidden="true">
          <span style={{ width: `${Math.min(100, Math.round(money.share * 100))}%` }} />
        </div>
      </div>
    </section>
  )

  return (
    <Screen
      title={t('shop.title')}
      back="#/plan"
      tabs={false}
      eyebrow={tripLabel}
      asideAfter
      aside={
        <>
          {wide && moneyTag(false)}

          <div className="walk-nav">
            <button
              type="button"
              className="btn btn-quiet"
              disabled={index === 0}
              onClick={() => {
                const prev = index - 1
                dispatch({ type: 'mark', product: items[prev]!.product, mark: null })
                dispatch({ type: 'walkIndex', index: prev })
              }}
            >
              <IconBack />
              {t('shop.prev')}
            </button>
            <button
              type="button"
              className="btn btn-quiet walk-list-toggle"
              aria-expanded={showList}
              onClick={() => setShowList((v) => !v)}
            >
              <IconList />
              {t('shop.allList')}
            </button>
          </div>

          <ul className={`product-list walk-list${showList ? ' is-open' : ''}`}>
            {items.map((l, i) => (
              <WalkRow
                key={l.product}
                product={l.product}
                qty={l.qty}
                mark={walk.marks[l.product]}
                now={i === index}
              />
            ))}
          </ul>
        </>
      }
      action={
        showSubs ? (
          wide ? undefined : (
            moneyTag(true)
          )
        ) : (
          <>
            {!wide && moneyTag(true)}
            <div className="action-pair">
              <button
                type="button"
                className="btn btn-secondary btn-big"
                onClick={() => {
                  setShowSubs(true)
                  requestAnimationFrame(() =>
                    document.getElementById('subs')?.scrollIntoView({ behavior: 'smooth' }),
                  )
                }}
              >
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
          </>
        )
      }
    >
      <div className="walk-progress">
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
              style={deptVar(catalog.productById.get(l.product))}
            />
          ))}
        </ol>
        <p className="walk-left">{t('shop.left', { n: leftCount })}</p>
      </div>

      <article className="aisle" aria-labelledby="item-name" style={deptVar(p)}>
        <div className="aisle-sign">
          <span>{dept?.name}</span>
          <span className="step">{t('shop.step', { n: index + 1, total: items.length })}</span>
        </div>
        <div className="aisle-card">
          <div className="aisle-img">
            <img src={imgUrl.product(p)} alt="" width={208} height={208} fetchPriority="high" />
          </div>
          <p className="product-name" id="item-name">
            {p.name}
          </p>
          <p className="take">
            <span className="take-label">{t('shop.take')}</span>{' '}
            <strong>{t('shop.packs', { qty: line.qty, pack: p.pack })}</strong>
          </p>
          {!simple && (
            <p className="note">{t('shop.price', { price: formatRub(line.price * line.qty) })}</p>
          )}
          <ListenButton text={speech} auto={state.settings.autoSpeak} className="aisle-listen" />
        </div>
      </article>

      {showSubs && (
        <section className="card subs-card" aria-labelledby="subs" data-testid="subs">
          <h2 id="subs">{t('shop.subsTitle')}</h2>
          {subs.length ? (
            <>
              <p className="hint">{t('shop.subsHint')}</p>
              <ul className="product-list">
                {subs.map((s) => (
                  <ProductRow
                    key={s.product}
                    productId={s.product}
                    note={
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
                      className="btn btn-primary btn-wide"
                      onClick={() => {
                        dispatch({ type: 'substitute', from: line.product, to: s.product })
                        // Замена встаёт на место исходного товара и сразу считается взятой.
                        const list = items.map((l) =>
                          l.product === line.product ? { ...l, product: s.product } : l,
                        )
                        markAndNext(s.product, 'taken', list)
                      }}
                    >
                      <IconCheck />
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
              className="btn btn-secondary"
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
    </Screen>
  )
}
