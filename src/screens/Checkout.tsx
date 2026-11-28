import { useEffect, useState } from 'react'
import { catalog, prostoUrl, t } from '../data'
import { formatRub, setAsideOrder } from '../domain/budget'
import { STEPS, type Help, type Step } from '../domain/diary'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { IconCard, IconPhone } from '../ui/Icons'
import { usePlan } from '../usePlan'

function CashierCard({ partial, onClose }: { partial: boolean; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="cashier-card" role="dialog" aria-modal="true" aria-labelledby="cashier-text">
      <p className="big" id="cashier-text">
        {t('checkout.card')}
      </p>
      <p style={{ fontSize: '1.3rem' }}>
        {partial ? t('checkout.card.partial') : t('checkout.card.whole')}
      </p>
      <button type="button" className="btn btn-big" onClick={onClose} autoFocus>
        {t('checkout.closeCard')}
      </button>
    </div>
  )
}

export function DiaryForm({ onDone }: { onDone: () => void }) {
  const { dispatch } = useStore()
  const { lines, total } = usePlan()
  const [steps, setSteps] = useState<Partial<Record<Step, Help>>>({})
  return (
    <section className="card" aria-labelledby="diary-form">
      <h2 id="diary-form">{t('diaryForm.title')}</h2>
      {STEPS.map((step) => (
        <fieldset key={step} className="chips" style={{ display: 'block' }}>
          <legend style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
            {t(`diaryForm.${step}`)}
          </legend>
          <div
            className="chips"
            role="radiogroup"
            aria-label={t(`diaryForm.${step}`)}
            style={{ margin: 0 }}
          >
            {(['self', 'hint', 'help'] as const).map((h) => (
              <button
                key={h}
                type="button"
                role="radio"
                className="chip"
                aria-checked={steps[step] === h}
                onClick={() => setSteps((s) => ({ ...s, [step]: h }))}
              >
                {t(`diaryForm.${h}`)}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={Object.keys(steps).length === 0}
          onClick={() => {
            dispatch({
              type: 'addDiary',
              entry: {
                date: new Date().toISOString().slice(0, 10),
                steps,
                items: lines.length,
                sum: Math.round(total),
              },
            })
            onDone()
          }}
        >
          {t('diaryForm.save')}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onDone}>
          {t('diaryForm.skip')}
        </button>
      </div>
    </section>
  )
}

export function Checkout() {
  const { state, dispatch } = useStore()
  const { plan, walk, settings } = state
  const { trips } = usePlan()
  const chain = catalog.chains.chains.find((c) => c.id === plan.chain) ?? catalog.chains.chains[0]!
  const partial = chain.partial
  const [card, setCard] = useState(false)
  const [refused, setRefused] = useState(false)
  const [short, setShort] = useState(false)
  const [stage, setStage] = useState<'steps' | 'diary' | 'saved'>('steps')
  // Номер следующего похода фиксируем при нажатии «Покупка готова»: после последнего похода ход сбрасывается.
  const [nextTrip, setNextTrip] = useState<number | null>(null)

  const tripIndex = Math.min(walk.trip, Math.max(0, trips.length - 1))
  const taken = (trips[tripIndex] ?? []).filter((l) => walk.marks[l.product] === 'taken')
  const hasNextTrip = tripIndex < trips.length - 1
  const tel = chain.hotline.replace(/[^\d]/g, '')

  if (stage !== 'steps') {
    const dishes = plan.dishes.map((d) => catalog.dishById.get(d.id)).filter((d) => d !== undefined)
    return (
      <Screen
        title={t('checkout.done')}
        back=""
        action={
          nextTrip !== null ? (
            <button
              type="button"
              className="btn btn-primary btn-big"
              onClick={() => {
                dispatch({ type: 'walkTrip', trip: nextTrip })
                window.location.hash = href('shop')
              }}
            >
              {t('trips.trip', { n: nextTrip + 1 })}
            </button>
          ) : (
            <a className="btn btn-primary btn-big" href="#/">
              {t('nav.home')}
            </a>
          )
        }
      >
        {stage === 'diary' ? (
          <>
            <p>{t('checkout.doneHint')}</p>
            <DiaryForm onDone={() => setStage('saved')} />
          </>
        ) : (
          <p className="callout info" role="status">
            {t('diaryForm.saved')}
          </p>
        )}
        {dishes.some((d) => d.prostoSlug) && (
          <section className="card">
            <h2>{t('diaryForm.cookLater')}</h2>
            <ul className="product-list">
              {dishes
                .filter((d) => d.prostoSlug)
                .map((d) => (
                  <li key={d.id} style={{ marginBottom: '0.5rem' }}>
                    <a
                      className="btn btn-big"
                      href={prostoUrl(d.prostoSlug!)}
                      target="_blank"
                      rel="noopener"
                    >
                      {d.name}
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </Screen>
    )
  }

  const stepsText = [
    t('checkout.step1'),
    t('checkout.step2'),
    t('checkout.step3'),
    t('checkout.step4'),
    partial ? t('checkout.step5.partial') : t('checkout.step5.whole'),
  ]

  return (
    <Screen
      title={t('checkout.title')}
      back="#/shop"
      speech={`${t('checkout.speak')} ${stepsText.join(' ')}`}
      action={
        <button
          type="button"
          className="btn btn-primary btn-big"
          onClick={() => {
            if (hasNextTrip) setNextTrip(tripIndex + 1)
            // Последний поход закончен: отметки «Взял» не должны перейти в следующую покупку.
            else dispatch({ type: 'resetWalk' })
            setStage('diary')
          }}
        >
          {t('checkout.done')}
        </button>
      }
    >
      <ol className="steps">
        <li>{stepsText[0]}</li>
        <li>
          <div>
            {stepsText[1]}
            <br />
            <span className="note">{t('checkout.step2.card')}</span>
            <div style={{ marginTop: '0.5rem' }}>
              <button type="button" className="btn" onClick={() => setCard(true)}>
                <IconCard />
                {t('checkout.showCard')}
              </button>
            </div>
          </div>
        </li>
        <li>{stepsText[2]}</li>
        <li>{stepsText[3]}</li>
        <li>{stepsText[4]}</li>
      </ol>

      <div className="btn-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className="btn btn-danger"
          aria-expanded={refused}
          onClick={() => setRefused((v) => !v)}
        >
          {t('checkout.refused')}
        </button>
        <button
          type="button"
          className="btn"
          aria-expanded={short}
          onClick={() => setShort((v) => !v)}
        >
          {t('checkout.short')}
        </button>
      </div>

      {refused && (
        <section className="callout danger" aria-labelledby="refused">
          <h2 id="refused">{t('checkout.refused.title')}</h2>
          <ol>
            <li>{t('checkout.refused.1')}</li>
            <li>
              {t('checkout.refused.2')}{' '}
              <a href={catalog.chains.exceptionsUrl} target="_blank" rel="noopener">
                {t('shop.checkLink')}
              </a>
            </li>
            <li>{t('checkout.refused.3')}</li>
          </ol>
          <a className="btn btn-big" href={`tel:${tel}`} data-testid="hotline">
            <IconPhone />
            {t('checkout.call', { phone: chain.hotline })}
          </a>
        </section>
      )}

      {short && (
        <section className="callout" aria-labelledby="short">
          <h2 id="short">{t('checkout.short.title')}</h2>
          <p>{t('checkout.short.text')}</p>
          <ol data-testid="set-aside">
            {setAsideOrder(taken).map((l) => (
              <li key={l.product}>
                {catalog.productById.get(l.product)?.name}
                {!settings.simpleMoney && `, ${formatRub(l.price * l.qty)}`}
              </li>
            ))}
          </ol>
          <p>{t('checkout.short.orPay')}</p>
        </section>
      )}

      {card && <CashierCard partial={partial} onClose={() => setCard(false)} />}
    </Screen>
  )
}
