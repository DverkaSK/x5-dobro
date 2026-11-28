/**
 * Перевод таблицы средних цен Росстата в цены упаковок наших товаров по регионам.
 * Чистые функции: их проверяют unit-тесты на сохранённом фрагменте файла.
 */

export interface ProductRef {
  id: string
  rosstat?: { code: number; qty: number; factor?: number }
}

export interface ManualPrice {
  product: string
  /** Примерная цена упаковки в среднем по России, ₽. */
  price: number
}

export interface PriceTable {
  /** Коды позиций Росстата по колонкам. */
  codes: (number | null)[]
  /** Строки: код территории, название, значения по колонкам. */
  territories: { code: number; name: string; values: (number | null)[] }[]
}

export const RF_CODE = 643

/** Субъект РФ: код вида 14000000000. Россия целиком — 643. */
export function isRegionCode(code: number): boolean {
  return code === RF_CODE || (code >= 1_000_000_000 && code % 1_000_000_000 === 0)
}

const NAME_FIXES: [RegExp, string][] = [
  [/^Российская Федерация$/, 'Россия в среднем'],
  [/^Город Москва.*/, 'Москва'],
  [/^Город Санкт-Петербург.*/, 'Санкт-Петербург'],
  [/^Город федерального значения Севастополь$/, 'Севастополь'],
  [/^Кемеровская область - Кузбасс$/, 'Кемеровская область'],
  [/^Чувашская Республика - Чувашия$/, 'Чувашская Республика'],
  [/\s*\([^)]*\)\s*$/, ''],
]

export function cleanRegionName(name: string): string {
  let n = name.replace(/\s+/g, ' ').trim()
  for (const [re, to] of NAME_FIXES) n = n.replace(re, to)
  return n.trim()
}

/** Разбор листа Росстата: строка с кодами позиций, ниже — территории. */
export function parseRosstatSheet(rows: (string | number | null)[][]): PriceTable {
  const headerIdx = rows.findIndex((r) => r[0] === 'Код территории')
  if (headerIdx < 0) throw new Error('В листе нет строки «Код территории» — формат файла изменился')
  const header = rows[headerIdx] ?? []
  const codes = header.map((c, i) => (i >= 2 && typeof c === 'number' ? c : null))
  const territories: PriceTable['territories'] = []
  for (const r of rows.slice(headerIdx + 1)) {
    const code = r[0]
    const name = r[1]
    if (typeof code !== 'number' || typeof name !== 'string') continue
    territories.push({
      code,
      name,
      values: codes.map((_, i) => (typeof r[i] === 'number' ? (r[i] as number) : null)),
    })
  }
  return { codes, territories }
}

export interface BuiltPrices {
  regions: { id: string; name: string }[]
  rows: { region: string; product: string; price: number }[]
  warnings: string[]
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  if (!s.length) return 1
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2
}

/**
 * Цена упаковки = цена Росстата за единицу × сколько единиц в упаковке × поправка.
 * Если в регионе нет цены позиции — берём цену по России × индекс цен региона.
 * Товары без позиции Росстата: ручная цена по России × индекс цен региона.
 * Индекс региона — медиана отношений «цена в регионе / цена по России» по нашим товарам.
 */
export function buildPrices(
  table: PriceTable,
  products: ProductRef[],
  manual: ManualPrice[],
): BuiltPrices {
  const warnings: string[] = []
  const col = new Map<number, number>()
  table.codes.forEach((c, i) => {
    if (c !== null && !col.has(c)) col.set(c, i)
  })
  const rf = table.territories.find((t) => t.code === RF_CODE)
  if (!rf) throw new Error('В таблице нет строки «Российская Федерация»')
  const regions = table.territories.filter((t) => isRegionCode(t.code))

  const unitPrice = (t: PriceTable['territories'][number], code: number): number | null => {
    const i = col.get(code)
    return i === undefined ? null : (t.values[i] ?? null)
  }

  for (const p of products) {
    if (p.rosstat && (!col.has(p.rosstat.code) || unitPrice(rf, p.rosstat.code) === null))
      throw new Error(`Позиция Росстата ${p.rosstat.code} для товара «${p.id}» не найдена в файле`)
  }

  const out: BuiltPrices = { regions: [], rows: [], warnings }
  for (const t of regions) {
    const ratios: number[] = []
    for (const p of products) {
      if (!p.rosstat) continue
      const v = unitPrice(t, p.rosstat.code)
      const base = unitPrice(rf, p.rosstat.code)
      if (v !== null && base) ratios.push(v / base)
    }
    const index = median(ratios)
    const id = String(t.code)
    out.regions.push({ id, name: cleanRegionName(t.name) })
    for (const p of products) {
      let price: number
      if (p.rosstat) {
        const { code, qty, factor = 1 } = p.rosstat
        const v = unitPrice(t, code)
        const unit = v ?? (unitPrice(rf, code) as number) * index
        if (v === null)
          warnings.push(
            `${cleanRegionName(t.name)}: нет цены позиции ${code}, взята цена по России × индекс региона`,
          )
        price = unit * qty * factor
      } else {
        const m = manual.find((x) => x.product === p.id)
        if (!m)
          throw new Error(
            `Для товара «${p.id}» нет ни позиции Росстата, ни ручной цены в prices-manual.csv`,
          )
        price = m.price * index
      }
      out.rows.push({ region: id, product: p.id, price: Math.max(1, Math.round(price)) })
    }
  }
  return out
}

/** «10(2026)» → { month: 10, year: 2026 } */
export function parseSheetName(name: string): { month: number; year: number } | null {
  const m = /^(\d{1,2})\((\d{4})\)$/.exec(name.trim())
  return m ? { month: Number(m[1]), year: Number(m[2]) } : null
}

const MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
]

export function monthLabel(month: number, year: number): string {
  return `${MONTHS[month - 1] ?? month} ${year}`
}

export function toCsv(rows: BuiltPrices['rows']): string {
  return (
    ['region,product,price', ...rows.map((r) => `${r.region},${r.product},${r.price}`)].join('\n') +
    '\n'
  )
}

export function parseManualCsv(csv: string): ManualPrice[] {
  const [, ...lines] = csv.replace(/^﻿/, '').trim().split(/\r?\n/)
  return lines
    .filter((l) => l.trim())
    .map((l) => {
      const [product = '', price = ''] = l.split(',')
      return { product: product.trim(), price: Number(price) }
    })
}
