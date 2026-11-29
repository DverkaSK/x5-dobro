import { useState, type ReactNode } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { catalog, prostoUrl, t } from '../data'
import { formatRub, setAsideOrder } from '../domain/budget'
import { STEPS, type Help, type Step } from '../domain/diary'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { ChoiceGroup } from '../ui/Controls'
import { IconAlert, IconBook, IconCard, IconCheck, IconPhone, IconWallet, IconX } from '../ui/Icons'
import { usePlan } from '../usePlan'
import { ListenButton } from '../ui/ListenButton'
import { haptic } from '../telegram'

/**
 * Карточка для кассира на весь экран. React Aria Modal: фокус внутри, фон недоступен,
 * Escape закрывает, фокус возвращается на кнопку «Показать кассиру».
 */
function CashierCard({ partial, onClose }: { partial: boolean; onClose: () => void }) {
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      className="cashier-overlay"
    >
      <Modal className="cashier-card">
        <Dialog className="cashier-dialog" aria-labelledby="cashier-text">
          <div className="cashier-inner">
            <span className="cashier-icon" aria-hidden="true">
              <IconCard />
            </span>
            <p className="big" id="cashier-text">
              {t('checkout.card')}
            </p>
            <p className="cashier-sub">
              {partial ? t('checkout.card.partial') : t('checkout.card.whole')}
            </p>
            <ListenButton
              text={`${t('checkout.card')} ${partial ? t('checkout.card.partial') : t('checkout.card.whole')}`}
              label={t('checkout.sayCard')}
              rate={1}
              className="cashier-say"
            />
          </div>
          <Button slot="close" className="btn btn-secondary btn-big" autoFocus>
            <IconX />
            {t('checkout.closeCard')}
          </Button>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

/** Шаг оплаты. «Послушать» читает только этот шаг. */
function Step({ n, text, children }: { n: number; text: string; children?: ReactNode }) {
  return (
    <li>
      <div>
        {text}
        {children}
      </div>
      <ListenButton compact text={text} label={t('checkout.listenStep', { n })} />
    </li>
  )
}

export function DiaryForm({ onDone }: { onDone: () => void }) {
  const { dispatch } = useStore()
  const { lines, total } = usePlan()
  const [steps, setSteps] = useState<Partial<Record<Step, Help>>>({})
  const [missing, setMissing] = useState(false)
  return (
    <section className="card diary-form" aria-labelledby="diary-form">
      <h2 id="diary-form">{t('diaryForm.title')}</h2>
      {STEPS.map((step) => (
        <fieldset key={step} className="diary-step">
          <legend>{t(`diaryForm.${step}`)}</legend>
          <ChoiceGroup<Help>
            label={t(`diaryForm.${step}`)}
            className="segmented help-scale"
            itemClassName="chip"
            value={steps[step] ?? null}
            options={(['self', 'hint', 'help'] as const).map((h) => ({
              value: h,
              label: t(`diaryForm.${h}`),
              className: `help-${h}`,
            }))}
            onChange={(h) => {
              setMissing(false)
              setSteps((s) => ({ ...s, [step]: h }))
            }}
          />
        </fieldset>
      ))}
      <p className="field-error" role="alert" id="diary-missing">
        {missing ? t('diaryForm.missing') : ''}
      </p>
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          aria-describedby={missing ? 'diary-missing' : undefined}
          onClick={() => {
            // Проверяем при нажатии, а не выключаем кнопку: так понятно, что сделать.
            if (Object.keys(steps).length === 0) {
              setMissing(true)
              document
                .querySelector<HTMLElement>('.diary-step [role="radio"], .diary-step input')
                ?.focus()
              return
            }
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
          <IconCheck />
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
        narrow
        title={t('checkout.done')}
        back=""
        tabs={false}
        action={
          // Пока заполняют дневник, главная кнопка одна — «Сохранить в дневник».
          stage === 'diary' ? undefined : nextTrip !== null ? (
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
        <div className="celebrate" aria-hidden="true">
          <IconCheck />
        </div>
        {stage === 'diary' ? (
          <>
            <p className="lead">{t('checkout.doneHint')}</p>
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
            <ul className="link-list">
              {dishes
                .filter((d) => d.prostoSlug)
                .map((d) => (
                  <li key={d.id}>
                    <a
                      className="btn btn-secondary btn-big"
                      href={prostoUrl(d.prostoSlug!)}
                      target="_blank"
                      rel="noopener"
                    >
                      <IconBook />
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
      narrow
      title={t('checkout.title')}
      back="#/shop"
      tabs={false}
      action={
        <button
          type="button"
          className="btn btn-primary btn-big"
          onClick={() => {
            haptic('success')
            if (hasNextTrip) setNextTrip(tripIndex + 1)
            // Последний поход закончен: отметки «Взял» не должны перейти в следующую покупку.
            else dispatch({ type: 'resetWalk' })
            setStage('diary')
          }}
        >
          <IconCheck />
          {t('checkout.paid')}
        </button>
      }
    >
      <p className="lead">{t('checkout.intro')}</p>
      <ol className="steps timeline">
        <Step n={1} text={stepsText[0]!} />
        <Step n={2} text={stepsText[1]!}>
          <span className="step-note">{t('checkout.step2.card')}</span>
          <button
            type="button"
            className="btn btn-secondary step-btn"
            onClick={() => setCard(true)}
          >
            <IconCard />
            {t('checkout.showCard')}
          </button>
        </Step>
        <Step n={3} text={stepsText[2]!} />
        <Step n={4} text={stepsText[3]!} />
        <Step n={5} text={stepsText[4]!} />
      </ol>

      <div className="trouble">
        <button
          type="button"
          className={`trouble-btn danger${refused ? ' open' : ''}`}
          aria-expanded={refused}
          onClick={() => setRefused((v) => !v)}
        >
          <IconAlert />
          {t('checkout.refused')}
        </button>
        <button
          type="button"
          className={`trouble-btn${short ? ' open' : ''}`}
          aria-expanded={short}
          onClick={() => setShort((v) => !v)}
        >
          <IconWallet />
          {t('checkout.short')}
        </button>
      </div>

      {refused && (
        <section className="callout danger" aria-labelledby="refused">
          <h2 id="refused">{t('checkout.refused.title')}</h2>
          <ol>
            <li>{t('checkout.refused.1')}</li>
            <li>
              {t('checkout.refused.2')} <a href={href('stores')}>{t('stores.change')}</a>
            </li>
            <li>{t('checkout.refused.3')}</li>
          </ol>
          <a className="btn btn-danger-solid btn-big" href={`tel:${tel}`} data-testid="hotline">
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
