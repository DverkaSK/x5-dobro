/**
 * Проверка ясного языка: npm run lint:text
 * Проверяет тексты интерфейса (data/texts.json) и названия блюд и товаров.
 * Ключи из списка EXEMPT — тексты не для покупателя (например, пометка о конкурсе).
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkText, type Problem } from './lib/plain-language'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const json = (f: string) => JSON.parse(readFileSync(join(ROOT, 'data', f), 'utf8')) as unknown

/** Тексты для куратора и фонда: правила мягче, но сокращения и канцелярит всё равно запрещены. */
const CURATOR_PREFIXES = ['curator.', 'report.', 'about.', 'fund.']

const problems: Problem[] = []
for (const [key, text] of Object.entries(json('texts.json') as Record<string, string>)) {
  const forCurator = CURATOR_PREFIXES.some((p) => key.startsWith(p))
  problems.push(...checkText(key, text, forCurator ? 25 : undefined))
}
for (const d of json('dishes.json') as { id: string; name: string }[])
  problems.push(...checkText(`блюдо ${d.id}`, d.name))
for (const p of json('products.json') as { id: string; name: string; pack: string }[]) {
  problems.push(...checkText(`товар ${p.id}`, p.name))
  problems.push(...checkText(`упаковка ${p.id}`, p.pack))
}

if (problems.length) {
  console.error(`Ясный язык: найдено замечаний — ${problems.length}`)
  for (const p of problems) console.error(`  • ${p.key}: ${p.message}`)
  process.exit(1)
}
console.log('Ясный язык: замечаний нет.')
