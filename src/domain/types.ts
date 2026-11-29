export type ChainId = '5ka' | 'perek'

/** План покупки. Целиком помещается в ссылку куратора, поэтому без лишних полей. */
export interface Plan {
  v: 1
  chain: ChainId | null
  /** Сумма на сертификате, ₽. */
  budget: number | null
  region: string
  /** Выбранные блюда и сколько раз приготовить каждое. */
  dishes: { id: string; times: number }[]
  /** Товары, которые уже есть дома. */
  have: string[]
  /** Товары, добавленные вручную или из подсказок: id → упаковок. */
  extras: Record<string, number>
  /** Ручная правка количества: id → упаковок. */
  qty: Record<string, number>
  /** Убранные из списка товары. */
  removed: string[]
  /** Замены: что → на что. */
  subs: Record<string, string>
  /** На сколько походов делить (только «Пятёрочка»). */
  trips: number
  /** Человек сам переложил товар в поход: id → номер похода с нуля. Необязательно — старые планы без него. */
  tripOf?: Record<string, number>
}

export interface Line {
  product: string
  /** Целых упаковок. */
  qty: number
  /** Цена одной упаковки, ₽. */
  price: number
  /** Блюда, для которых нужен товар. Пусто — добавлен вручную. */
  dishes: string[]
  /** Если товар — замена, исходный товар. */
  replaces?: string
}

export function emptyPlan(region: string): Plan {
  return {
    v: 1,
    chain: null,
    budget: null,
    region,
    dishes: [],
    have: [],
    extras: {},
    qty: {},
    removed: [],
    subs: {},
    trips: 1,
  }
}
