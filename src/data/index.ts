/**
 * Данные приложения. Файлы лежат в папке data/ и проверяются при сборке (npm run check:data),
 * поэтому здесь их можно использовать без повторной проверки.
 */
import departmentsJson from '../../data/departments.json'
import productsJson from '../../data/products.json'
import dishesJson from '../../data/dishes.json'
import regionsJson from '../../data/regions.json'
import pricesMetaJson from '../../data/prices-meta.json'
import textsJson from '../../data/texts.json'
import photoCreditsJson from '../../data/photo-credits.json'
import productCreditsJson from '../../data/product-credits.json'
import chainsJson from '../../data/chains.json'
import pricesCsv from '../../data/prices.csv?raw'
import type { Chains, Department, Dish, PricesMeta, Product, Region } from './schema'

export interface Catalog {
  departments: Department[]
  products: Product[]
  dishes: Dish[]
  regions: Region[]
  pricesMeta: PricesMeta
  chains: Chains
  /** Цена упаковки: prices.get(region)?.get(product) */
  prices: Map<string, Map<string, number>>
  productById: Map<string, Product>
  dishById: Map<string, Dish>
  deptById: Map<string, Department>
}

export function parsePrices(csv: string): Map<string, Map<string, number>> {
  const map = new Map<string, Map<string, number>>()
  const lines = csv.trim().split(/\r?\n/).slice(1)
  for (const line of lines) {
    const [region = '', product = '', price = ''] = line.split(',')
    let byProduct = map.get(region)
    if (!byProduct) map.set(region, (byProduct = new Map()))
    byProduct.set(product, Number(price))
  }
  return map
}

export function makeCatalog(parts: {
  departments: Department[]
  products: Product[]
  dishes: Dish[]
  regions: Region[]
  pricesMeta: PricesMeta
  chains: Chains
  pricesCsv: string
}): Catalog {
  return {
    ...parts,
    prices: parsePrices(parts.pricesCsv),
    productById: new Map(parts.products.map((p) => [p.id, p])),
    dishById: new Map(parts.dishes.map((d) => [d.id, d])),
    deptById: new Map(parts.departments.map((d) => [d.id, d])),
  }
}

export const catalog: Catalog = makeCatalog({
  departments: departmentsJson as Department[],
  products: productsJson as Product[],
  dishes: dishesJson as Dish[],
  regions: regionsJson as Region[],
  pricesMeta: pricesMetaJson as PricesMeta,
  chains: chainsJson as Chains,
  pricesCsv,
})

export const texts: Record<string, string> = textsJson

/** Текст интерфейса по ключу с подстановкой: t('left', { sum: 880 }) */
export function t(key: string, vars?: Record<string, string | number>): string {
  let s = texts[key]
  if (s === undefined) {
    if (import.meta.env.DEV) console.warn(`Нет текста «${key}» в data/texts.json`)
    return key
  }
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export const imgUrl = {
  product: (p: Product) => `./img/products/${p.img}`,
  dish: (d: Dish) => `./img/dishes/${d.img}`,
}

export interface PhotoCredit {
  title?: string
  author: string
  license: string
  licenseUrl?: string
  source?: string
}

/** Авторы и лицензии фото блюд (data/photo-credits.json). Ключ — id блюда. */
export const photoCredits = photoCreditsJson as Record<string, PhotoCredit>

/** Авторы и лицензии фото продуктов (data/product-credits.json). Ключ — id товара. */
export const productCredits = productCreditsJson as Record<string, PhotoCredit>

export const prostoUrl = (slug: string) => `https://prosto.food.ru/recipes/${slug}/`
