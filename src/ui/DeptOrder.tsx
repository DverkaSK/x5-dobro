import { Button, GridList, GridListItem, useDragAndDrop } from 'react-aria-components'
import { catalog, t } from '../data'
import { useDispatch, useStore } from '../state'
import { IconDown, IconGrip, IconUndo, IconUp } from './Icons'

/** Обычный порядок отделов — как в данных. */
export function defaultDeptOrder(): string[] {
  return [...catalog.departments].sort((a, b) => a.order - b.order).map((d) => d.id)
}

/** Переставить ключи keys на место target (до или после него). */
export function reorder(
  order: string[],
  keys: string[],
  target: string,
  position: 'before' | 'after' | 'on',
): string[] {
  const rest = order.filter((id) => !keys.includes(id))
  let at = rest.indexOf(target)
  if (at < 0) return order
  if (position === 'after') at += 1
  rest.splice(at, 0, ...keys)
  return rest
}

/**
 * Порядок отделов в своём магазине. Перетаскивание (мышь, палец, клавиатура — React Aria)
 * и кнопки «выше / ниже» для тех, кому тянуть трудно.
 */
export function DeptOrder() {
  const { state } = useStore()
  const dispatch = useDispatch()
  const custom = state.settings.deptOrder
  const order = custom ?? defaultDeptOrder()
  const save = (deptOrder: string[] | null) => dispatch({ type: 'settings', patch: { deptOrder } })
  const name = (id: string) => catalog.deptById.get(id)?.name ?? id
  const move = (id: string, step: -1 | 1) => {
    const i = order.indexOf(id)
    const j = i + step
    if (j < 0 || j >= order.length) return
    const next = [...order]
    next[i] = order[j]!
    next[j] = id
    save(next)
  }
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((k) => ({ 'text/plain': name(String(k)) })),
    onReorder: (e) =>
      save(reorder(order, [...e.keys].map(String), String(e.target.key), e.target.dropPosition)),
  })
  return (
    <>
      <GridList
        aria-labelledby="dept-order"
        aria-describedby="dept-order-hint"
        className="dept-order"
        dragAndDropHooks={dragAndDropHooks}
      >
        {order.map((id, i) => (
          <GridListItem
            key={id}
            id={id}
            textValue={name(id)}
            className="dept-order-item"
            style={{ ['--dept' as string]: `var(--dept-${id})` }}
          >
            {/* Ручка перетаскивания — цветной кружок с номером: экономит ширину на телефоне. */}
            <Button
              slot="drag"
              className="dept-grip"
              aria-label={t('settings.deptDrag', { name: name(id), n: i + 1 })}
            >
              <span className="dept-order-num">{i + 1}</span>
              <IconGrip />
            </Button>
            <span className="dept-order-name">{name(id)}</span>
            <Button
              className="btn btn-icon dept-up"
              aria-label={t('settings.deptUp', { name: name(id) })}
              isDisabled={i === 0}
              onPress={() => move(id, -1)}
            >
              <IconUp />
            </Button>
            <Button
              className="btn btn-icon dept-down"
              aria-label={t('settings.deptDown', { name: name(id) })}
              isDisabled={i === order.length - 1}
              onPress={() => move(id, 1)}
            >
              <IconDown />
            </Button>
          </GridListItem>
        ))}
      </GridList>
      {custom && (
        <button type="button" className="btn btn-quiet" onClick={() => save(null)}>
          <IconUndo />
          {t('settings.deptReset')}
        </button>
      )}
    </>
  )
}
