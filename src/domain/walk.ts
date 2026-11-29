import type { Catalog } from '../data'
import { packPrice } from './plan'
import type { Line } from './types'

const STORAGE_ORDER = { shelf: 0, fridge: 1, freezer: 2 } as const

/**
 * Порядок прохода по магазину: отделы по порядку, охлаждённое и заморозка — в конце.
 * Если человек расставил отделы как в своём магазине (deptOrder), идём строго по его порядку.
 */
export function walkOrder(lines: Line[], catalog: Catalog, deptOrder?: string[] | null): Line[] {
  if (deptOrder && deptOrder.length > 0) {
    const pos = (l: Line) => {
      const i = deptOrder.indexOf(catalog.productById.get(l.product)?.dept ?? '')
      return i < 0 ? 99 : i
    }
    return [...lines].sort((a, b) => pos(a) - pos(b))
  }
  const key = (l: Line) => {
    const p = catalog.productById.get(l.product)
    const dept = p ? (catalog.deptById.get(p.dept)?.order ?? 99) : 99
    const storage = p ? STORAGE_ORDER[p.storage] : 0
    return storage * 1000 + dept
  }
  return [...lines].sort((a, b) => key(a) - key(b))
}

/**
 * Деление на походы («Пятёрочка» — можно частями). Долгое хранение — в первые походы,
 * скоропортящееся — в последний. Суммы походов выравниваются жадно.
 */
export function splitTrips(
  lines: Line[],
  n: number,
  catalog: Catalog,
  tripOf: Record<string, number> = {},
): Line[][] {
  return tripSlots(lines, n, catalog, tripOf).filter((t) => t.length > 0)
}

/** То же деление, но с пустыми походами: номер похода не съезжает, когда человек перекладывает товары. */
export function tripSlots(
  lines: Line[],
  n: number,
  catalog: Catalog,
  tripOf: Record<string, number> = {},
): Line[][] {
  const count = Math.max(1, Math.min(n, 4))
  if (count === 1) return [lines]
  const trips: Line[][] = Array.from({ length: count }, () => [])
  const sums = new Array<number>(count).fill(0)
  // Сначала то, что человек сам разложил по походам.
  const manual = (l: Line) => {
    const t = tripOf[l.product]
    return t !== undefined && t < count ? t : undefined
  }
  for (const l of lines) {
    const t = manual(l)
    if (t === undefined) continue
    trips[t]!.push(l)
    sums[t]! += l.price * l.qty
  }
  const auto = lines.filter((l) => manual(l) === undefined)
  const isLong = (l: Line) => catalog.productById.get(l.product)?.longLife ?? false
  const perishables = auto.filter((l) => !isLong(l))
  const longLife = auto.filter(isLong).sort((a, b) => b.price * b.qty - a.price * a.qty)
  // Скоропортящееся — всё в последний поход, чтобы не испортилось.
  const last = count - 1
  for (const l of perishables) {
    trips[last]!.push(l)
    sums[last]! += l.price * l.qty
  }
  // Долгое хранение — в поход с наименьшей суммой, при равенстве — в более ранний.
  for (const l of longLife) {
    let best = 0
    for (let i = 1; i < count; i++) if (sums[i]! < sums[best]!) best = i
    trips[best]!.push(l)
    sums[best]! += l.price * l.qty
  }
  return trips
}

/** До трёх замен с ценой и разницей к текущему товару (за то же количество упаковок). */
export function substitutesFor(line: Line, catalog: Catalog, region: string) {
  const original = line.replaces ?? line.product
  const p = catalog.productById.get(original)
  if (!p) return []
  return p.substitutes
    .filter((id) => id !== line.product && catalog.productById.has(id))
    .slice(0, 3)
    .map((id) => {
      const price = packPrice(catalog, region, id)
      return { product: id, price, diff: (price - line.price) * line.qty }
    })
}
