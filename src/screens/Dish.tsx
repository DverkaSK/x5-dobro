import { catalog, imgUrl, prostoUrl, t } from '../data'
import { dishNeeds } from '../domain/plan'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { ProductRow } from '../ui/ProductRow'

export function Dish({ id }: { id: string }) {
  const { state, dispatch } = useStore()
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
  const productNames = needs.map((n) => catalog.productById.get(n.product)?.name).join(', ')

  return (
    <Screen
      title={dish.name}
      back="#/catalog"
      speech={t('dish.speak', {
        name: dish.name,
        servings: dish.servings * times,
        products: productNames,
      })}
      action={
        inPlan ? (
          <a className="btn btn-primary btn-big" href={href('plan')}>
            {t('dish.toList')}
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-big"
            onClick={() => dispatch({ type: 'dishTimes', id, times })}
          >
            {t('dish.add')}
          </button>
        )
      }
    >
      <img
        src={imgUrl.dish(dish)}
        alt=""
        width={320}
        height={240}
        style={{ width: '100%', maxWidth: '20rem', margin: '0 auto 1rem' }}
      />
      <p>
        <span className="badge">{t(`difficulty.${dish.difficulty}`)}</span>{' '}
        {t('catalog.servings', { n: dish.servings * times })}
      </p>

      <h2 id="times">{t('dish.times')}</h2>
      <div className="qty" role="group" aria-labelledby="times" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className="btn"
          aria-label={t('plan.less')}
          disabled={times <= 1}
          onClick={() => dispatch({ type: 'dishTimes', id, times: times - 1 })}
        >
          −
        </button>
        <output aria-live="polite">{times}</output>
        <button
          type="button"
          className="btn"
          aria-label={t('plan.more')}
          disabled={times >= 9}
          onClick={() => dispatch({ type: 'dishTimes', id, times: times + 1 })}
        >
          +
        </button>
      </div>

      <h2>{t('dish.products')}</h2>
      <p>{t('dish.productsHint')}</p>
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
            >
              <label className="check">
                <input
                  type="checkbox"
                  checked={have}
                  onChange={() => dispatch({ type: 'toggleHave', product: n.product })}
                />
                {t('dish.haveHome')}
              </label>
            </ProductRow>
          )
        })}
      </ul>

      <h2>{t('dish.equipment')}</h2>
      <p>
        {dish.equipment.length
          ? dish.equipment.map((e) => t(`equipment.${e}`)).join(', ')
          : t('dish.noEquipment')}
      </p>

      {dish.prostoSlug && (
        <section className="card">
          <a
            className="btn btn-big"
            href={prostoUrl(dish.prostoSlug)}
            target="_blank"
            rel="noopener"
          >
            {t('dish.howToCook')}
          </a>
          <p className="note" style={{ margin: '0.5rem 0 0' }}>
            {t('dish.howToCookHint')}
          </p>
        </section>
      )}

      {inPlan && (
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => dispatch({ type: 'toggleDish', id })}
        >
          {t('dish.removeFromList')}
        </button>
      )}
    </Screen>
  )
}
