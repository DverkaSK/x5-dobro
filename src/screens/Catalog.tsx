import { useState } from 'react'
import { catalog, imgUrl, t } from '../data'
import { equipmentIds } from '../data/constants'
import type { Dish } from '../data/schema'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { IconCheck } from '../ui/Icons'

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

export function Catalog() {
  const { state, dispatch } = useStore()
  const [difficulty, setDifficulty] = useState<Difficulty>('all')
  const noEq = state.settings.noEquipment
  const dishes = visibleDishes(catalog.dishes, difficulty, noEq)
  const selected = new Set(state.plan.dishes.map((d) => d.id))

  return (
    <Screen
      title={t('catalog.title')}
      speech={t('catalog.speak')}
      back=""
      action={
        selected.size > 0 ? (
          <a className="btn btn-primary btn-big" href={href('plan')}>
            {t('catalog.toList')} ({selected.size})
          </a>
        ) : undefined
      }
    >
      <p>{t('catalog.intro')}</p>

      <h2 id="f-diff">{t('catalog.filter.difficulty')}</h2>
      <div className="chips" role="group" aria-labelledby="f-diff">
        {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
          <button
            key={d}
            type="button"
            className="chip"
            aria-pressed={difficulty === d}
            onClick={() => setDifficulty(d)}
          >
            {d === 'all' ? t('catalog.filter.all') : t(`difficulty.${d}`)}
          </button>
        ))}
      </div>

      <h2 id="f-eq">{t('catalog.filter.equipment')}</h2>
      <div className="chips" role="group" aria-labelledby="f-eq">
        {equipmentIds.map((e) => (
          <button
            key={e}
            type="button"
            className="chip"
            aria-pressed={noEq.includes(e)}
            onClick={() =>
              dispatch({
                type: 'settings',
                patch: {
                  noEquipment: noEq.includes(e) ? noEq.filter((x) => x !== e) : [...noEq, e],
                },
              })
            }
          >
            {t(`equipment.no.${e}`)}
          </button>
        ))}
      </div>

      {dishes.length === 0 ? (
        <p className="callout">{t('catalog.empty')}</p>
      ) : (
        <ul className="dish-grid" aria-label={t('catalog.title')}>
          {dishes.map((d) => (
            <li key={d.id}>
              <a
                className={`dish-card${selected.has(d.id) ? ' selected' : ''}`}
                href={href('dish', d.id)}
                data-difficulty={d.difficulty}
              >
                <img src={imgUrl.dish(d)} alt="" width={160} height={120} loading="lazy" />
                <span className="name">{d.name}</span>
                <span className="meta">
                  {t(`difficulty.${d.difficulty}`)}. {t('catalog.servings', { n: d.servings })}
                </span>
                {selected.has(d.id) && (
                  <span className="badge">
                    <IconCheck /> {t('catalog.selected')}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  )
}
