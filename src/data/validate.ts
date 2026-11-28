import { z } from 'zod'
import { Chains, Department, Dish, PriceRow, PricesMeta, Product, Region, Texts } from './schema'

/** Сырые данные из файлов в папке data/. */
export interface RawBundle {
  departments: unknown
  products: unknown
  dishes: unknown
  regions: unknown
  pricesCsv: string
  pricesMeta: unknown
  texts: unknown
  chains: unknown
  /** Имена файлов картинок, которые реально лежат в public/img. */
  productImages?: string[]
  dishImages?: string[]
}

export function parsePricesCsv(csv: string): { rows: unknown[]; errors: string[] } {
  const lines = csv.replace(/^﻿/, '').trim().split(/\r?\n/)
  const header = lines.shift()?.trim()
  const errors: string[] = []
  if (header !== 'region,product,price') {
    errors.push(
      `prices.csv: первая строка должна быть "region,product,price", а сейчас "${header}"`,
    )
    return { rows: [], errors }
  }
  const rows = lines
    .filter((l) => l.trim())
    .map((line) => {
      const [region, product, price] = line.split(',')
      return { region, product, price: Number(price) }
    })
  return { rows, errors }
}

function zodErrors(file: string, error: z.ZodError, data: unknown): string[] {
  return error.issues.map((issue) => {
    const [index, ...rest] = issue.path
    let where = issue.path.join('.')
    if (typeof index === 'number' && Array.isArray(data)) {
      const item = data[index] as { id?: string } | undefined
      where = `запись №${index + 1}${item?.id ? ` («${item.id}»)` : ''}${rest.length ? `, поле ${rest.join('.')}` : ''}`
    }
    return `${file}: ${where} — ${issue.message}`
  })
}

/**
 * Проверяет все данные приложения. Возвращает список ошибок на русском.
 * Пустой список — данные в порядке.
 */
export function validateBundle(raw: RawBundle): string[] {
  const errors: string[] = []
  const parse = <T>(file: string, schema: z.ZodType<T>, data: unknown): T | undefined => {
    const r = schema.safeParse(data)
    if (!r.success) {
      errors.push(...zodErrors(file, r.error, data))
      return undefined
    }
    return r.data
  }

  const departments = parse('departments.json', z.array(Department), raw.departments)
  const products = parse('products.json', z.array(Product), raw.products)
  const dishes = parse('dishes.json', z.array(Dish), raw.dishes)
  const regions = parse('regions.json', z.array(Region), raw.regions)
  const meta = parse('prices-meta.json', PricesMeta, raw.pricesMeta)
  parse('texts.json', Texts, raw.texts)
  parse('chains.json', Chains, raw.chains)
  const csv = parsePricesCsv(raw.pricesCsv)
  errors.push(...csv.errors)
  const prices = parse('prices.csv', z.array(PriceRow), csv.rows)

  if (!departments || !products || !dishes || !regions || !prices || !meta) return errors

  const dupes = <T extends { id: string }>(file: string, list: T[]) => {
    const seen = new Set<string>()
    for (const item of list) {
      if (seen.has(item.id)) errors.push(`${file}: идентификатор «${item.id}» встречается дважды`)
      seen.add(item.id)
    }
  }
  dupes('departments.json', departments)
  dupes('products.json', products)
  dupes('dishes.json', dishes)
  dupes('regions.json', regions)

  const deptIds = new Set(departments.map((d) => d.id))
  const productIds = new Set(products.map((p) => p.id))
  const productImages = raw.productImages ? new Set(raw.productImages) : undefined
  const dishImages = raw.dishImages ? new Set(raw.dishImages) : undefined

  for (const p of products) {
    if (!deptIds.has(p.dept))
      errors.push(`products.json: у товара «${p.id}» нет отдела «${p.dept}» в departments.json`)
    for (const s of p.substitutes) {
      if (!productIds.has(s))
        errors.push(`products.json: у товара «${p.id}» замена «${s}» не найдена среди товаров`)
      if (s === p.id) errors.push(`products.json: товар «${p.id}» не может заменять сам себя`)
    }
    if (productImages && !productImages.has(p.img))
      errors.push(`products.json: у товара «${p.id}» нет картинки public/img/products/${p.img}`)
  }

  for (const d of dishes) {
    for (const item of d.items) {
      if (!productIds.has(item.product))
        errors.push(
          `dishes.json: в блюде «${d.id}» товар «${item.product}» не найден в products.json`,
        )
    }
    if (dishImages && !dishImages.has(d.img))
      errors.push(`dishes.json: у блюда «${d.id}» нет картинки public/img/dishes/${d.img}`)
  }

  const regionIds = new Set(regions.map((r) => r.id))
  if (!regionIds.has(meta.defaultRegion))
    errors.push(
      `prices-meta.json: регион по умолчанию «${meta.defaultRegion}» не найден в regions.json`,
    )
  const priced = new Set(prices.map((p) => `${p.region}|${p.product}`))
  for (const row of prices) {
    if (!regionIds.has(row.region))
      errors.push(`prices.csv: регион «${row.region}» не найден в regions.json`)
  }
  for (const r of regions) {
    for (const p of products) {
      if (!priced.has(`${r.id}|${p.id}`))
        errors.push(`prices.csv: нет цены товара «${p.id}» для региона «${r.name}» (${r.id})`)
    }
  }

  return errors
}
