import { z } from 'zod'

/** Идентификатор: латиница в нижнем регистре, цифры и дефис. */
const id = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'латиница, цифры и дефис, например "grechka"')

import { equipmentIds } from './constants'

export { equipmentIds }
export const Equipment = z.enum(equipmentIds)
export type Equipment = z.infer<typeof Equipment>

export const Department = z.object({
  id,
  name: z.string().min(1),
  /** Порядок прохода по магазину: меньше — раньше. */
  order: z.number().int(),
})
export type Department = z.infer<typeof Department>

export const Product = z.object({
  id,
  name: z.string().min(1),
  /** Как продаётся: «пачка 900 г», «10 штук». */
  pack: z.string().min(1),
  dept: id,
  /** Где лежит в магазине: полка, холодильник, морозильник. */
  storage: z.enum(['shelf', 'fridge', 'freezer']),
  longLife: z.boolean(),
  protein: z.boolean(),
  /** Чем заменить, если нет в магазине (до трёх товаров). */
  substitutes: z.array(id).max(3),
  img: z.string().regex(/^[a-z0-9-]+\.(webp|png|jpg|svg)$/, 'имя файла картинки, например "grechka.webp"'),
  /**
   * Позиция Росстата: код из файла средних цен и сколько единиц Росстата (кг, л, 10 шт.)
   * в одной упаковке. factor — поправка, если товар дороже средней позиции.
   */
  rosstat: z
    .object({
      code: z.number().int(),
      qty: z.number().positive(),
      factor: z.number().positive().optional(),
    })
    .optional(),
})
export type Product = z.infer<typeof Product>

export const DishItem = z.object({
  product: id,
  /** Сколько упаковок уходит на одно приготовление, например 0.2. */
  packs: z.number().positive(),
})

export const Dish = z.object({
  id,
  name: z.string().min(1),
  servings: z.number().int().positive(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  equipment: z.array(Equipment),
  img: z.string().regex(/^[a-z0-9-]+\.(webp|png|jpg|svg)$/),
  /** Адрес рецепта на prosto.food.ru без домена: часть после /recipes/. */
  prostoSlug: id.optional(),
  items: z.array(DishItem).min(1),
})
export type Dish = z.infer<typeof Dish>

export const Region = z.object({
  id: z.string().regex(/^\d+$/),
  name: z.string().min(1),
})
export type Region = z.infer<typeof Region>

export const PricesMeta = z.object({
  source: z.string(),
  url: z.string().url(),
  /** Месяц цен по-русски: «октябрь 2026». */
  month: z.string(),
  updated: z.string(),
  /** Регион по умолчанию. */
  defaultRegion: z.string(),
})
export type PricesMeta = z.infer<typeof PricesMeta>

export const PriceRow = z.object({
  region: z.string().regex(/^\d+$/),
  product: id,
  price: z.number().int().positive(),
})
export type PriceRow = z.infer<typeof PriceRow>

export const Texts = z.record(z.string(), z.string())
export type Texts = z.infer<typeof Texts>

export const Chains = z.object({
  chains: z.array(
    z.object({
      id: z.enum(['5ka', 'perek']),
      name: z.string(),
      /** true — сертификат можно тратить частями. */
      partial: z.boolean(),
      hotline: z.string().regex(/^8 \d{3} \d{3}-\d{2}-\d{2}$/),
    }),
  ),
  nominals: z.array(z.number().int().positive()),
  /** Ссылка на список магазинов, где сертификаты не принимают. */
  exceptionsUrl: z.string().url(),
})
export type Chains = z.infer<typeof Chains>
