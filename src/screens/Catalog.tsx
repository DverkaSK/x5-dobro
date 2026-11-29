import { memo, useState } from 'react'
import { catalog, imgUrl, t } from '../data'
import { equipmentIds } from '../data/constants'
import type { Dish } from '../data/schema'
import { href, parseHash } from '../router'
import { useDispatch, useStore } from '../state'
import { Screen } from '../ui/Screen'
import { Button } from 'react-aria-components'
import { FilterToggle, Tip } from '../ui/Controls'
import { IconCheck, IconPlus } from '../ui/Icons'

type Difficulty = Dish['difficulty'] | 'all'

export function visibleDishes(
  dishes: Dish[],
  difficulty: Difficulty,
  noEquipment: string[],
): Dish[] {
  return dishes.filter(
    (d) =>
      (difficulty === 'all' || d.difficulty === difficulty) &&
      !d.equipment.some((e) => noEquipment.includes(e)),
  )
}

const LEVELS = ['all', 'easy', 'medium', 'hard'] as const

function levelFromHash(): Difficulty {
  const level = parseHash(window.location.hash).query.get('level')
  return (LEVELS as readonly string[]).includes(level ?? '') ? (level as Difficulty) : 'all'
}

export function Catalog() {
  const { state, dispatch } = useStore()
  // Фильтр живёт в адресе (#/catalog?level=easy): ссылкой можно поделиться, «Назад» его не теряет.
  const [difficulty, setDifficultyState] = useState<Difficulty>(() => levelFromHash())
  const setDifficulty = (d: Difficulty) => {
    setDifficultyState(d)
    const url = new URL(window.location.href)
    url.hash = d === 'all' ? '#/catalog' : `#/catalog?level=${d}`
    window.history.replaceState(null, '', url)
  }
  const noEq = state.settings.noEquipment
  const dishes = visibleDishes(catalog.dishes, difficulty, noEq)
  const selected = new Set(state.plan.dishes.map((d) => d.id))

  return (
    <Screen
      title={t('catalog.title')}
      action={
        selected.size > 0 ? (
          <a className="btn btn-primary btn-big" href={href('plan')}>
            {t('catalog.toList')}
            <span className="count-pill">{t('catalog.toListCount', { n: selected.size })}</span>
          </a>
        ) : undefined
      }
    >
      <div className="filter-rows">
        <h2 id="f-diff" className="visually-hidden">
          {t('catalog.filter.difficulty')}
        </h2>
        <div className="scroll-chips" role="group" aria-labelledby="f-diff">
          {LEVELS.map((d) => (
            <FilterToggle
              key={d}
              data-level={d}
              selected={difficulty === d}
              onChange={() => setDifficulty(d)}
            >
              {d === 'all' ? t('catalog.filter.all') : t(`difficulty.${d}`)}
            </FilterToggle>
          ))}
        </div>
        <h2 id="f-eq" className="filter-label">
          {t('catalog.filter.equipment')}
        </h2>
        <div className="scroll-chips" role="group" aria-labelledby="f-eq">
          {equipmentIds.map((e) => (
            <FilterToggle
              key={e}
              className="chip chip-toggle"
              selected={noEq.includes(e)}
              onChange={(on) =>
                dispatch({
                  type: 'settings',
                  patch: { noEquipment: on ? [...noEq, e] : noEq.filter((x) => x !== e) },
                })
              }
            >
              {t(`equipment.no.${e}`)}
            </FilterToggle>
          ))}
        </div>
      </div>

      <p className="result-count" aria-live="polite">
        {t('catalog.found', { n: dishes.length })}
      </p>

      {dishes.length === 0 ? (
        <p className="callout">{t('catalog.empty')}</p>
      ) : (
        <ul className="dish-grid" aria-label={t('catalog.title')}>
          {dishes.map((d) => (
            <DishCard key={d.id} dish={d} isIn={selected.has(d.id)} />
          ))}
        </ul>
      )}
    </Screen>
  )
}

/** Карточка блюда. memo: добавление одного блюда не перерисовывает остальные. */
const DishCard = memo(function DishCard({ dish: d, isIn }: { dish: Dish; isIn: boolean }) {
  const dispatch = useDispatch()
  return (
    <li className="dish-item">
      <a
        className={`dish-card${isIn ? ' selected' : ''}`}
        href={href('dish', d.id)}
        data-difficulty={d.difficulty}
      >
        <span className="dish-img">
          <img src={imgUrl.dish(d)} alt="" width={180} height={180} loading="lazy" />
        </span>
        <span className="name">{d.name}</span>
        <span className="meta">
          <span className={`level level-${d.difficulty}`}>{t(`difficulty.${d.difficulty}`)}</span>
          <span>{t('catalog.servings', { n: d.servings })}</span>
        </span>
        {isIn && (
          <span className="selected-flag">
            <IconCheck /> {t('catalog.selected')}
          </span>
        )}
      </a>
      <Tip text={isIn ? t('catalog.tipRemove') : t('catalog.tipAdd')}>
        <Button
          className={`quick-add${isIn ? ' is-in' : ''}`}
          aria-label={t(isIn ? 'catalog.quickRemoveLabel' : 'catalog.quickAddLabel', {
            name: d.name,
          })}
          onPress={() => dispatch({ type: 'toggleDish', id: d.id })}
        >
          {isIn ? <IconCheck /> : <IconPlus />}
        </Button>
      </Tip>
    </li>
  )
})
