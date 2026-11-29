import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { Plan } from './types'

/**
 * План в ссылке без сервера. Компактная форма: короткие ключи, без пустых полей.
 * Формат версионирован (v), чтобы старые ссылки читались после изменений.
 * В плане нет персональных данных — только блюда, суммы и товары.
 */
interface Compact {
  v: 1
  c?: 'p' | 'k'
  b?: number
  r?: string
  d?: [string, number][]
  h?: string[]
  e?: [string, number][]
  q?: [string, number][]
  x?: string[]
  s?: [string, string][]
  t?: number
  /** Товар → поход (ручная раскладка). */
  o?: [string, number][]
}

export function encodePlan(plan: Plan): string {
  const c: Compact = { v: 1 }
  if (plan.chain) c.c = plan.chain === '5ka' ? 'p' : 'k'
  if (plan.budget) c.b = plan.budget
  c.r = plan.region
  if (plan.dishes.length) c.d = plan.dishes.map((d) => [d.id, d.times])
  if (plan.have.length) c.h = plan.have
  const extras = Object.entries(plan.extras)
  if (extras.length) c.e = extras
  const qty = Object.entries(plan.qty)
  if (qty.length) c.q = qty
  if (plan.removed.length) c.x = plan.removed
  const subs = Object.entries(plan.subs)
  if (subs.length) c.s = subs
  if (plan.trips > 1) c.t = plan.trips
  const tripOf = Object.entries(plan.tripOf ?? {})
  if (plan.trips > 1 && tripOf.length) c.o = tripOf
  return compressToEncodedURIComponent(JSON.stringify(c))
}

const isStr = (x: unknown): x is string => typeof x === 'string' && x.length < 100
const isNum = (x: unknown): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1_000_000
const pairs = <T>(x: unknown, check: (v: unknown) => v is T): [string, T][] =>
  Array.isArray(x)
    ? x.filter((p): p is [string, T] => Array.isArray(p) && isStr(p[0]) && check(p[1]))
    : []

/** Разбор ссылки. Битая или чужая ссылка → null, без исключений. */
export function decodePlan(code: string): Plan | null {
  let c: Compact
  try {
    const json = decompressFromEncodedURIComponent(code)
    if (!json) return null
    c = JSON.parse(json) as Compact
  } catch {
    return null
  }
  if (!c || typeof c !== 'object' || c.v !== 1) return null
  const tripOf = Object.fromEntries(pairs(c.o, isNum).filter(([, n]) => n < 4))
  return {
    v: 1,
    chain: c.c === 'p' ? '5ka' : c.c === 'k' ? 'perek' : null,
    budget: isNum(c.b) ? c.b : null,
    region: isStr(c.r) ? c.r : '643',
    dishes: pairs(c.d, isNum).map(([id, times]) => ({ id, times })),
    have: Array.isArray(c.h) ? c.h.filter(isStr) : [],
    extras: Object.fromEntries(pairs(c.e, isNum)),
    qty: Object.fromEntries(pairs(c.q, isNum)),
    removed: Array.isArray(c.x) ? c.x.filter(isStr) : [],
    subs: Object.fromEntries(pairs(c.s, isStr)),
    trips: isNum(c.t) && c.t >= 1 && c.t <= 4 ? Math.floor(c.t) : 1,
    ...(Object.keys(tripOf).length ? { tripOf } : {}),
  }
}

export function planLink(plan: Plan, base = window.location.href): string {
  const url = new URL(base)
  url.hash = `#/p/${encodePlan(plan)}`
  url.search = ''
  return url.toString()
}
