/**
 * Проверка данных приложения: npm run check:data
 * Запускается перед каждой сборкой и в CI. При ошибке сборка останавливается.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateBundle } from '../src/data/validate'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const json = (f: string): unknown => JSON.parse(readFileSync(join(ROOT, 'data', f), 'utf8'))
const images = (dir: string) =>
  existsSync(join(ROOT, dir))
    ? readdirSync(join(ROOT, dir)).filter((f) => /\.(webp|png|jpg|svg)$/.test(f))
    : []

let errors: string[]
try {
  errors = validateBundle({
    departments: json('departments.json'),
    products: json('products.json'),
    dishes: json('dishes.json'),
    regions: json('regions.json'),
    pricesCsv: readFileSync(join(ROOT, 'data', 'prices.csv'), 'utf8'),
    pricesMeta: json('prices-meta.json'),
    texts: json('texts.json'),
    chains: json('chains.json'),
    productImages: images('public/img/products'),
    dishImages: images('public/img/dishes'),
  })
} catch (e) {
  errors = [`Не удалось прочитать файл данных: ${(e as Error).message}`]
}

if (errors.length) {
  console.error(`Найдены ошибки в данных (${errors.length}):`)
  for (const e of errors.slice(0, 50)) console.error(`  • ${e}`)
  if (errors.length > 50) console.error(`  … и ещё ${errors.length - 50}`)
  process.exit(1)
}
console.log('Данные в порядке.')
