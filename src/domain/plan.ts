import type { Catalog } from '../data'
import type { Line, Plan } from './types'

/** Чтобы 0.1 + 0.2 не давало 0.30000000000000004 и лишнюю упаковку. */
const EPS = 1e-9

export function packPrice(catalog: Catalog, region: string, product: string): number {
  return (
    catalog.prices.get(region)?.get(product) ??
    catalog.prices.get(catalog.pricesMeta.defaultRegion)?.get(product) ??
    0
  )
}

/**
 * Список покупок: продукты всех выбранных блюд без дублей, округлённые вверх до целых упаковок,
 * минус «есть дома» и убранные, плюс добавленные вручную, с учётом замен и ручного количества.
 */
export function buildLines(plan: Plan, catalog: Catalog): Line[] {
  const need = new Map<string, { packs: number; dishes: string[] }>()
  for (const { id, times } of plan.dishes) {
    const dish = catalog.dishById.get(id)
    if (!dish || times <= 0) continue
    for (const item of dish.items) {
      const cur = need.get(item.product) ?? { packs: 0, dishes: [] }
      cur.packs += item.packs * times
      if (!cur.dishes.includes(id)) cur.dishes.push(id)
      need.set(item.product, cur)
    }
  }

  const lines = new Map<string, Line>()
  const add = (original: string, qty: number, dishes: string[]) => {
    if (plan.removed.includes(original) || qty <= 0) return
    const replacement = plan.subs[original]
    const product = replacement && catalog.productById.has(replacement) ? replacement : original
    const existing = lines.get(product)
    if (existing) {
      existing.qty += qty
      existing.dishes.push(...dishes.filter((d) => !existing.dishes.includes(d)))
      return
    }
    lines.set(product, {
      product,
      qty,
      price: packPrice(catalog, plan.region, product),
      dishes: [...dishes],
      ...(product !== original ? { replaces: original } : {}),
    })
  }

  for (const [product, { packs, dishes }] of need) {
    if (plan.have.includes(product)) continue
    add(product, Math.ceil(packs - EPS), dishes)
  }
  for (const [product, qty] of Object.entries(plan.extras)) {
    if (catalog.productById.has(product)) add(product, qty, [])
  }
  for (const line of lines.values()) {
    const override = plan.qty[line.product]
    if (override !== undefined) line.qty = override
  }
  return [...lines.values()].filter((l) => l.qty > 0)
}

export function total(lines: Line[]): number {
  return lines.reduce((sum, l) => sum + l.price * l.qty, 0)
}

/** Товары, которые нужны блюдам (для экрана блюда и отметки «есть дома»). */
export function dishNeeds(dishId: string, times: number, catalog: Catalog) {
  const dish = catalog.dishById.get(dishId)
  if (!dish) return []
  return dish.items.map((i) => ({ product: i.product, qty: Math.ceil(i.packs * times - EPS) }))
}
