import { useState } from 'react'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { catalog, imgUrl, photoCredits, prostoUrl, t } from '../data'
import { dishNeeds } from '../domain/plan'
import { go, href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { ProductRow } from '../ui/ProductRow'
import { Stepper } from '../ui/Stepper'
import { IconBook, IconCheck, IconPlus, IconUndo } from '../ui/Icons'

export function Dish({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  // Окно «Вернуть продукты в список?» — до раннего выхода: хуки вызываются всегда в одном порядке.
  const [ask, setAsk] = useState(false)
  const dish = catalog.dishById.get(id)
  if (!dish) {
    return (
      <Screen title={t('dish.notFound')} back="#/catalog">
        <a className="btn" href={href('catalog')}>
          {t('plan.chooseDishes')}
        </a>
      </Screen>
    )
  }
  const inPlan = state.plan.dishes.find((d) => d.id === id)
  const times = inPlan?.times ?? 1
  const needs = dishNeeds(id, times, catalog)

  // Продукты этого блюда, которые раньше убрали из списка. Перед переходом к списку — спросить, вернуть ли.
  const removedHere = inPlan ? needs.filter((n) => state.plan.removed.includes(n.product)) : []
  const toList = (restore: boolean) => {
    if (restore) for (const n of removedHere) dispatch({ type: 'restore', product: n.product })
    setAsk(false)
    go('plan')
  }

  const credit = photoCredits[dish.id]
  const haveCount = needs.filter((n) => state.plan.have.includes(n.product)).length

  return (
    <Screen
      title={dish.name}
      back="#/catalog"
      action={
        inPlan ? (
          removedHere.length > 0 ? (
            <button type="button" className="btn btn-primary btn-big" onClick={() => setAsk(true)}>
              {t('dish.toList')}
            </button>
          ) : (
            <a className="btn btn-primary btn-big" href={href('plan')}>
              {t('dish.toList')}
            </a>
          )
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-big"
            onClick={() => dispatch({ type: 'dishTimes', id, times })}
          >
            <IconPlus />
            {t('dish.add')}
          </button>
        )
      }
    >
      <div className="dish-layout">
        <div className="dish-media">
          <div className="dish-hero">
            <img src={imgUrl.dish(dish)} alt="" width={360} height={360} fetchPriority="high" />
            {inPlan && (
              <span className="selected-flag">
                <IconCheck /> {t('dish.inList')}
              </span>
            )}
          </div>
          {credit && (
            <p className="photo-credit">
              <a href={credit.source} target="_blank" rel="noopener">
                {t('photo.credit', { author: credit.author, license: credit.license })}
              </a>
            </p>
          )}
          <ul className="facts" aria-label={dish.name}>
            <li>
              <span className={`level level-${dish.difficulty}`}>
                {t(`difficulty.${dish.difficulty}`)}
              </span>
            </li>
            <li>{t('catalog.servings', { n: dish.servings * times })}</li>
            {dish.equipment.map((e) => (
              <li key={e}>{t(`equipment.${e}`)}</li>
            ))}
          </ul>

          <section className="card row-card" aria-labelledby="times">
            <h2 id="times" className="row-card-title">
              {t('dish.times')}
            </h2>
            <Stepper
              value={times}
              min={1}
              max={9}
              label={t('dish.times')}
              labelLess={t('plan.less')}
              labelMore={t('plan.more')}
              onChange={(v) => dispatch({ type: 'dishTimes', id, times: v })}
            />
          </section>
        </div>
        <div className="dish-info">
          <div className="section-head">
            <h2>{t('dish.products')}</h2>
            {haveCount > 0 && <span className="pill">{t('dish.haveCount', { n: haveCount })}</span>}
          </div>
          <p className="hint">{t('dish.productsHint')}</p>
          <ul className="product-list">
            {needs.map((n) => {
              const p = catalog.productById.get(n.product)
              const have = state.plan.have.includes(n.product)
              return (
                <ProductRow
                  key={n.product}
                  productId={n.product}
                  muted={have}
                  sub={`${n.qty} × ${p?.pack ?? ''}`}
                  side={
                    <label className={`have-toggle${have ? ' on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={have}
                        onChange={() => dispatch({ type: 'toggleHave', product: n.product })}
                      />
                      <span>{t('dish.haveHome')}</span>
                    </label>
                  }
                />
              )
            })}
          </ul>

          {dish.equipment.length === 0 && <p className="hint">{t('dish.noEquipment')}</p>}

          {dish.prostoSlug && (
            <section className="recipe-card">
              <a
                className="btn btn-secondary btn-big"
                href={prostoUrl(dish.prostoSlug)}
                target="_blank"
                rel="noopener"
              >
                <IconBook />
                {t('dish.howToCook')}
              </a>
              <p className="note">{t('dish.howToCookHint')}</p>
            </section>
          )}

          {inPlan && (
            <button
              type="button"
              className="btn btn-quiet btn-danger-text"
              onClick={() => dispatch({ type: 'toggleDish', id })}
            >
              {t('dish.removeFromList')}
            </button>
          )}
        </div>
      </div>
      {ask && (
        <ModalOverlay
          isOpen
          isDismissable
          onOpenChange={(open) => open || setAsk(false)}
          className="sheet-overlay"
        >
          <Modal className="sheet confirm-sheet">
            <Dialog role="alertdialog" className="confirm-dialog" aria-labelledby="restore-title">
              <Heading slot="title" id="restore-title">
                {t('dish.restore.title')}
              </Heading>
              <p>
                {t('dish.restore.text', {
                  names: removedHere
                    .map((n) => catalog.productById.get(n.product)?.name.toLocaleLowerCase('ru'))
                    .join(', '),
                })}
              </p>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-big"
                  autoFocus
                  onClick={() => toList(true)}
                >
                  <IconUndo />
                  {t('dish.restore.yes')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-big"
                  onClick={() => toList(false)}
                >
                  {t('dish.restore.no')}
                </button>
              </div>
            </Dialog>
          </Modal>
        </ModalOverlay>
      )}
    </Screen>
  )
}
