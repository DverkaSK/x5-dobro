import {
  Button,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Tree,
  TreeItem,
  TreeItemContent,
  useDragAndDrop,
} from 'react-aria-components'
import { catalog, t } from '../data'
import { formatRub } from '../domain/budget'
import { total } from '../domain/plan'
import { tripSlots, walkOrder } from '../domain/walk'
import { useDispatch, useStore } from '../state'
import { usePlan } from '../usePlan'
import { IconChevron, IconGrip, IconMove } from './Icons'
import { deptVar } from './ProductRow'

const tripKey = (i: number) => `trip-${i}`
const tripIndex = (key: string) => (key.startsWith('trip-') ? Number(key.slice(5)) : null)

/**
 * Что в какой поход: дерево «поход → продукты». Продукт перетаскивают в другой поход
 * (мышь, палец, клавиатура — React Aria) или переносят через меню «В поход N».
 */
export default function TripTree() {
  const { state } = useStore()
  const dispatch = useDispatch()
  const { lines } = usePlan()
  const { plan, settings } = state
  const simple = settings.simpleMoney
  const slots = tripSlots(lines, plan.trips, catalog, plan.tripOf).map((s) =>
    walkOrder(s, catalog, settings.deptOrder),
  )
  const slotOf = (product: string) => slots.findIndex((s) => s.some((l) => l.product === product))
  const name = (id: string) => catalog.productById.get(id)?.name ?? id
  const move = (product: string, trip: number) => dispatch({ type: 'moveToTrip', product, trip })

  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) =>
      [...keys]
        .map(String)
        .filter((k) => tripIndex(k) === null)
        .map((k) => ({ 'text/plain': name(k) })),
    onMove: (e) => {
      const target = String(e.target.key)
      const trip = tripIndex(target) ?? slotOf(target)
      if (trip < 0) return
      for (const k of e.keys) if (tripIndex(String(k)) === null) move(String(k), trip)
    },
  })

  return (
    <Tree
      aria-label={t('trips.treeLabel')}
      className="trip-tree"
      defaultExpandedKeys={slots.map((_, i) => tripKey(i))}
      dragAndDropHooks={dragAndDropHooks}
    >
      {slots.map((slot, i) => (
        <TreeItem
          key={tripKey(i)}
          id={tripKey(i)}
          textValue={t('trips.trip', { n: i + 1 })}
          className="trip-node"
        >
          <TreeItemContent>
            <Button
              slot="chevron"
              className="trip-chevron"
              aria-label={t('trips.toggle', { n: i + 1 })}
            >
              <IconChevron />
            </Button>
            <span className="trip-node-title">{t('trips.trip', { n: i + 1 })}</span>
            <span className="pill">
              <span className="visually-hidden">{t('trips.countLabel')} </span>
              {slot.length}
            </span>
            {!simple && slot.length > 0 && (
              <span className="trip-node-meta">{formatRub(total(slot))}</span>
            )}
          </TreeItemContent>
          {slot.map((l) => (
            <TreeItem
              key={l.product}
              id={l.product}
              textValue={name(l.product)}
              className="trip-leaf"
              style={deptVar(catalog.productById.get(l.product))}
            >
              <TreeItemContent>
                <Button
                  slot="drag"
                  className="dept-grip trip-grip"
                  aria-label={t('trips.drag', { name: name(l.product) })}
                >
                  <IconGrip />
                </Button>
                <span className="trip-leaf-dot" aria-hidden="true" />
                <span className="trip-leaf-name">{name(l.product)}</span>
                <MenuTrigger>
                  <Button
                    className="btn btn-icon trip-move"
                    aria-label={t('trips.move', { name: name(l.product) })}
                  >
                    <IconMove />
                  </Button>
                  <Popover className="menu-popover" placement="bottom end">
                    <Menu className="menu" onAction={(k) => move(l.product, Number(k))}>
                      {slots.map((_, j) =>
                        j === i ? null : (
                          <MenuItem key={j} id={j} className="menu-item">
                            {t('trips.moveTo', { n: j + 1 })}
                          </MenuItem>
                        ),
                      )}
                    </Menu>
                  </Popover>
                </MenuTrigger>
              </TreeItemContent>
            </TreeItem>
          ))}
        </TreeItem>
      ))}
    </Tree>
  )
}
