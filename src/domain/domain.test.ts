import { describe, expect, it } from 'vitest'
import { testCatalog as cat } from '../test/catalog'
import { buildLines, total } from './plan'
import {
  budgetState,
  perekrestokLeftover,
  setAsideOrder,
  suggestAdditions,
  suggestRemovals,
  WARN_SHARE,
} from './budget'
import { splitTrips, substitutesFor, walkOrder } from './walk'
import { decodePlan, encodePlan } from './codec'
import { emptyPlan, type Plan } from './types'

const plan = (over: Partial<Plan> = {}): Plan => ({ ...emptyPlan('643'), ...over })

describe('список покупок', () => {
  it('два блюда с общим продуктом — одна строка, округление вверх до упаковки', () => {
    const lines = buildLines(
      plan({
        dishes: [
          { id: 'omlet', times: 1 },
          { id: 'salat', times: 1 },
        ],
      }),
      cat,
    )
    const eggs = lines.filter((l) => l.product === 'yaytsa')
    expect(eggs).toHaveLength(1)
    expect(eggs[0]!.qty).toBe(1) // 0.4 + 0.6 = ровно 1, без лишней упаковки
    expect(eggs[0]!.dishes).toEqual(['omlet', 'salat'])
    expect(lines.find((l) => l.product === 'pomidory')!.qty).toBe(1) // 0.8 → 1
  })

  it('количество приготовлений умножает продукты', () => {
    const lines = buildLines(plan({ dishes: [{ id: 'salat', times: 3 }] }), cat)
    expect(lines.find((l) => l.product === 'yaytsa')!.qty).toBe(2) // 1.8 → 2
  })

  it('«есть дома» убирает продукт из списка', () => {
    const lines = buildLines(plan({ dishes: [{ id: 'kasha', times: 1 }], have: ['moloko'] }), cat)
    expect(lines.map((l) => l.product)).toEqual(['grechka'])
  })

  it('добавление, ручное количество, удаление и замена', () => {
    const lines = buildLines(
      plan({
        dishes: [{ id: 'kasha', times: 1 }],
        extras: { tushenka: 2 },
        qty: { moloko: 3 },
        subs: { grechka: 'ris' },
      }),
      cat,
    )
    expect(lines.find((l) => l.product === 'tushenka')!.qty).toBe(2)
    expect(lines.find((l) => l.product === 'moloko')!.qty).toBe(3)
    expect(lines.find((l) => l.product === 'ris')!.replaces).toBe('grechka')
    expect(lines.find((l) => l.product === 'grechka')).toBeUndefined()
    const removed = buildLines(
      plan({ dishes: [{ id: 'kasha', times: 1 }], removed: ['moloko'] }),
      cat,
    )
    expect(removed.map((l) => l.product)).toEqual(['grechka'])
  })

  it('цены выбранного региона', () => {
    const rf = total(buildLines(plan({ dishes: [{ id: 'kasha', times: 1 }] }), cat))
    const nn = total(buildLines(plan({ region: '22', dishes: [{ id: 'kasha', times: 1 }] }), cat))
    expect(rf).toBe(180)
    expect(nn).toBe(72 + 90)
  })
})

describe('бюджет', () => {
  it('хватает, мало, не хватает', () => {
    expect(budgetState(4120, 5000)).toMatchObject({ status: 'ok', left: 880 })
    expect(budgetState(4600, 5000).status).toBe('warn')
    expect(budgetState(5000 * WARN_SHARE, 5000).status).toBe('ok')
    expect(budgetState(5000, 5000).status).toBe('warn')
    expect(budgetState(5600, 5000)).toMatchObject({ status: 'over', left: -600 })
  })

  it('«Перекрёсток»: подсказка при остатке больше 10 %', () => {
    expect(perekrestokLeftover('perek', 3900, 5000)).toBe(1100)
    expect(perekrestokLeftover('perek', 4600, 5000)).toBeNull()
    expect(perekrestokLeftover('5ka', 3900, 5000)).toBeNull()
  })

  it('что убрать: сначала добавленное вручную, потом дорогое; закрывает перерасход', () => {
    const lines = buildLines(
      plan({ dishes: [{ id: 'kasha', times: 1 }], extras: { ryba: 1 } }),
      cat,
    )
    expect(suggestRemovals(lines, 50).map((l) => l.product)).toEqual(['ryba'])
    expect(suggestRemovals(lines, 0)).toEqual([])
    expect(setAsideOrder(lines)[0]!.product).toBe('ryba')
    expect(setAsideOrder(lines)).toHaveLength(lines.length)
  })

  it('подсказки на остаток помещаются в остаток, белок и долгое хранение — первыми', () => {
    const lines = buildLines(plan({ dishes: [{ id: 'kasha', times: 1 }] }), cat)
    const s = suggestAdditions(cat, '643', lines, 250)
    expect(s.every((x) => x.price <= 250)).toBe(true)
    expect(s[0]!.product).toBe('tushenka')
    expect(s.map((x) => x.product)).not.toContain('grechka')
    expect(suggestAdditions(cat, '643', lines, 0)).toEqual([])
  })
})

describe('магазин', () => {
  const lines = buildLines(
    plan({
      dishes: [
        { id: 'kasha', times: 1 },
        { id: 'omlet', times: 1 },
      ],
      extras: { ryba: 1, tushenka: 1 },
    }),
    cat,
  )

  it('охлаждённое и заморозка — в конце', () => {
    const order = walkOrder(lines, cat).map((l) => l.product)
    expect(order[0]).toBe('pomidory')
    expect(order.indexOf('grechka')).toBeLessThan(order.indexOf('ryba'))
    expect(order.indexOf('moloko')).toBeGreaterThan(order.indexOf('yaytsa'))
    expect(order.at(-1)).toBe('ryba')
  })

  it('свой порядок отделов: идём строго по нему, даже заморозка первой', () => {
    const custom = ['zamorozka', 'moloko', 'ovoshchi', 'krupy']
    const depts = walkOrder(lines, cat, custom).map((l) => cat.productById.get(l.product)!.dept)
    const seen = depts.filter((d, i) => depts.indexOf(d) === i)
    expect(seen).toEqual(custom.filter((d) => depts.includes(d)))
    expect(depts[0]).toBe('zamorozka')
  })

  it('деление на походы: долгое хранение раньше, скоропорт в последнем', () => {
    const trips = splitTrips(lines, 2, cat)
    expect(trips).toHaveLength(2)
    expect(trips[1]!.map((l) => l.product)).toEqual(
      expect.arrayContaining(['moloko', 'yaytsa', 'pomidory', 'ryba']),
    )
    expect(trips[0]!.every((l) => cat.productById.get(l.product)!.longLife)).toBe(true)
    expect(trips.flat()).toHaveLength(lines.length)
    expect(splitTrips(lines, 1, cat)).toEqual([lines])
  })

  it('замены — до трёх, с разницей в цене', () => {
    const s = substitutesFor(
      lines.find((l) => l.product === 'grechka')!,
      cat,
      '643',
    )
    expect(s.map((x) => x.product)).toEqual(['ris', 'makarony'])
    expect(s[0]!.diff).toBe(30)
  })
})

describe('ссылка куратора', () => {
  const full = plan({
    chain: 'perek',
    budget: 5000,
    region: '22',
    dishes: [{ id: 'kasha', times: 2 }],
    have: ['moloko'],
    extras: { tushenka: 1 },
    qty: { grechka: 2 },
    removed: ['pomidory'],
    subs: { grechka: 'ris' },
    trips: 2,
  })

  it('туда и обратно без потерь', () => {
    expect(decodePlan(encodePlan(full))).toEqual(full)
    expect(decodePlan(encodePlan(plan()))).toEqual(plan())
  })

  it('битая ссылка — null, без исключения', () => {
    expect(decodePlan('мусор')).toBeNull()
    expect(decodePlan(encodePlan(full).slice(0, 10))).toBeNull()
    expect(decodePlan('')).toBeNull()
  })

  it('максимальный план помещается в QR-код', () => {
    const big = plan({
      chain: '5ka',
      budget: 5000,
      region: '45000000000',
      dishes: Array.from({ length: 16 }, (_, i) => ({
        id: `zapechyonnye-kurinye-nozhki-v-spetsiyah-${i}`,
        times: 3,
      })),
      have: ['maslo-rast', 'sol', 'sahar', 'muka', 'specii'],
      extras: { tushenka: 2, chay: 1, 'konservy-ryba': 2 },
      trips: 3,
    })
    // QR версии 40 с коррекцией M вмещает 2331 символ; адрес сайта — около 80 символов.
    expect(encodePlan(big).length + 80).toBeLessThan(2331)
  })
})
