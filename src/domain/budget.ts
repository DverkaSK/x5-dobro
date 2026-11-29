import type { Catalog } from '../data'
import { packPrice } from './plan'
import type { ChainId, Line } from './types'

export type MoneyStatus = 'ok' | 'warn' | 'over'

export interface BudgetState {
  total: number
  budget: number
  left: number
  status: MoneyStatus
  /** Доля потраченного бюджета, 0…1 и больше. */
  share: number
}

/** Порог «денег осталось мало». */
export const WARN_SHARE = 0.9

export function budgetState(total: number, budget: number): BudgetState {
  const left = budget - total
  const share = budget > 0 ? total / budget : 1
  const status: MoneyStatus = left < 0 ? 'over' : share > WARN_SHARE ? 'warn' : 'ok'
  return { total, budget, left, status, share }
}

/** «Перекрёсток»: сертификат тратится за один раз — подсказываем, если остаток больше 10 %. */
export function perekrestokLeftover(
  chain: ChainId | null,
  total: number,
  budget: number,
): number | null {
  if (chain !== 'perek' || budget <= 0) return null
  const left = budget - total
  return left > budget * 0.1 ? left : null
}

/**
 * Что убрать, если не хватает: сначала добавленное вручную, потом то, что нужно меньшему числу блюд,
 * среди них — сначала дорогое. Возвращает минимальный набор, который закрывает перерасход.
 */
export function suggestRemovals(lines: Line[], over: number): Line[] {
  if (over <= 0) return []
  const order = [...lines].sort(
    (a, b) => a.dishes.length - b.dishes.length || b.price * b.qty - a.price * a.qty,
  )
  const out: Line[] = []
  let covered = 0
  for (const line of order) {
    if (covered >= over) break
    out.push(line)
    covered += line.price * line.qty
  }
  return out
}

/** Порядок «что отложить на кассе первым» — тот же принцип, весь список. */
export function setAsideOrder(lines: Line[]): Line[] {
  return suggestRemovals(lines, Number.POSITIVE_INFINITY)
}

/**
 * Подсказки на остаток: только то, что помещается в остаток, ещё не в списке.
 * Сначала долгое хранение и белок вместе, потом белок, потом долгое хранение (#1315 «скрытый голод»).
 */
export function suggestAdditions(
  catalog: Catalog,
  region: string,
  lines: Line[],
  left: number,
  limit = 6,
): { product: string; price: number }[] {
  if (left <= 0) return []
  const inList = new Set(lines.map((l) => l.product))
  const score = (p: { longLife: boolean; protein: boolean }) =>
    p.longLife && p.protein ? 0 : p.protein ? 1 : p.longLife ? 2 : 3
  return catalog.products
    .filter((p) => !inList.has(p.id))
    .map((p) => ({ p, price: packPrice(catalog, region, p.id) }))
    .filter(({ price }) => price > 0 && price <= left)
    .sort((a, b) => score(a.p) - score(b.p) || b.price - a.price)
    .slice(0, limit)
    .map(({ p, price }) => ({ product: p.id, price }))
}

export function formatRub(n: number): string {
  return `${Math.round(n).toLocaleString('ru-RU')} ₽`
}
