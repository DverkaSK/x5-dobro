import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildPrices,
  cleanRegionName,
  isRegionCode,
  parseRosstatSheet,
  parseSheetName,
  toCsv,
} from './prices'

const fragment = JSON.parse(
  readFileSync(join(import.meta.dirname, '../fixtures/rosstat-fragment.json'), 'utf8'),
) as (string | number | null)[][]

const products = [
  { id: 'grechka', rosstat: { code: 2307, qty: 0.9 } },
  { id: 'yaytsa', rosstat: { code: 1501, qty: 1 } },
  { id: 'moloko', rosstat: { code: 1111, qty: 1, factor: 1.1 } },
  { id: 'razryhlitel' },
]
const manual = [{ product: 'razryhlitel', price: 25 }]

describe('разбор файла Росстата', () => {
  const table = parseRosstatSheet(fragment)

  it('находит коды позиций и территории', () => {
    expect(table.codes.filter((c) => c !== null)).toEqual([2307, 1501, 1111])
    expect(table.territories.map((t) => t.code)).toContain(643)
  })

  it('оставляет только Россию и субъекты, без городов', () => {
    const built = buildPrices(table, products, manual)
    expect(built.regions.map((r) => r.name)).toEqual([
      'Россия в среднем',
      'Белгородская область',
      'Москва',
    ])
  })

  it('считает цену упаковки: цена за кг × вес × поправка, в целых рублях', () => {
    const built = buildPrices(table, products, manual)
    const price = (region: string, product: string) =>
      built.rows.find((r) => r.region === region && r.product === product)?.price
    expect(price('643', 'grechka')).toBe(Math.round(92.08 * 0.9))
    expect(price('643', 'moloko')).toBe(Math.round(99.3 * 1.1))
    expect(price('45000000000', 'yaytsa')).toBe(127)
  })

  it('ручная цена масштабируется индексом цен региона', () => {
    const built = buildPrices(table, products, manual)
    const rf = built.rows.find((r) => r.region === '643' && r.product === 'razryhlitel')?.price
    const msk = built.rows.find(
      (r) => r.region === '45000000000' && r.product === 'razryhlitel',
    )?.price
    expect(rf).toBe(25)
    expect(msk).toBeGreaterThan(25)
  })

  it('понятная ошибка, если позиции нет в файле', () => {
    expect(() => buildPrices(table, [{ id: 'x', rosstat: { code: 9999, qty: 1 } }], [])).toThrow(
      /9999/,
    )
  })

  it('понятная ошибка, если формат листа изменился', () => {
    expect(() => parseRosstatSheet([['что-то другое']])).toThrow(/Код территории/)
  })

  it('CSV начинается с заголовка', () => {
    expect(toCsv([{ region: '643', product: 'a', price: 1 }])).toBe(
      'region,product,price\n643,a,1\n',
    )
  })
})

describe('вспомогательные функции', () => {
  it('коды субъектов', () => {
    expect(isRegionCode(643)).toBe(true)
    expect(isRegionCode(14000000000)).toBe(true)
    expect(isRegionCode(14401000000)).toBe(false)
    expect(isRegionCode(30)).toBe(false)
  })
  it('названия регионов', () => {
    expect(cleanRegionName('Республика Татарстан (Татарстан)')).toBe('Республика Татарстан')
    expect(cleanRegionName('Город Санкт-Петербург город федерального значения')).toBe(
      'Санкт-Петербург',
    )
  })
  it('имя листа', () => {
    expect(parseSheetName('10(2026)')).toEqual({ month: 10, year: 2026 })
    expect(parseSheetName('Содержание')).toBeNull()
  })
})
