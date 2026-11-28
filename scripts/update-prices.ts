/**
 * Обновление цен из открытых данных Росстата.
 *
 *   npm run update:prices                 — скачать свежий файл с rosstat.gov.ru
 *   npm run update:prices -- --file x.xlsx — взять уже скачанный файл
 *
 * Источник: https://rosstat.gov.ru/statistics/price → «Средние потребительские цены
 * на отдельные товары по субъектам РФ», файл sred_potreb_cen_MM-YYYY.xlsx.
 * Сайт Росстата подписан сертификатом «Russian Trusted Root CA» Минцифры, поэтому
 * для запросов к нему добавляем этот корневой сертификат (scripts/certs). Проверку TLS не отключаем.
 *
 * Если скачать не удалось, файлы данных не меняются — сборка от сети не зависит.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { get } from 'node:https'
import { rootCertificates } from 'node:tls'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readXlsx } from './lib/xlsx'
import {
  buildPrices,
  monthLabel,
  parseManualCsv,
  parseRosstatSheet,
  parseSheetName,
  toCsv,
  type ProductRef,
} from './lib/prices'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = join(ROOT, 'data')
const PAGE = 'https://rosstat.gov.ru/statistics/price'
const ca = [
  ...rootCertificates,
  readFileSync(join(ROOT, 'scripts/certs/russian_trusted_root_ca.pem'), 'utf8'),
]

function download(url: string, redirects = 3): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    get(
      url,
      { ca, headers: { 'User-Agent': 'yasnaya-pokupka-prices/1.0' }, timeout: 60_000 },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirects > 0
        ) {
          res.resume()
          resolve(download(new URL(res.headers.location, url).toString(), redirects - 1))
          return
        }
        if (res.statusCode !== 200) {
          res.resume()
          reject(new Error(`${url}: ответ ${res.statusCode}`))
          return
        }
        const chunks: Buffer[] = []
        res.on('data', (c: Buffer) => chunks.push(c))
        res.on('end', () => resolve(Buffer.concat(chunks)))
      },
    )
      .on('timeout', function (this: { destroy(e: Error): void }) {
        this.destroy(new Error(`${url}: превышено время ожидания`))
      })
      .on('error', reject)
  })
}

async function findLatestFileUrl(): Promise<string> {
  const html = (await download(PAGE)).toString('utf8')
  const files = [...html.matchAll(/href="([^"]*sred_potreb_cen_(\d{2})-(\d{4})\.xlsx)"/g)].map(
    (m) => ({
      url: new URL(m[1] ?? '', PAGE).toString(),
      key: Number(m[3]) * 100 + Number(m[2]),
    }),
  )
  if (!files.length)
    throw new Error('На странице Росстата не найден файл sred_potreb_cen_MM-YYYY.xlsx')
  files.sort((a, b) => b.key - a.key)
  return (files[0] as { url: string }).url
}

async function main() {
  const fileArg = process.argv.indexOf('--file')
  let data: Uint8Array
  let sourceUrl = PAGE
  try {
    if (fileArg > 0 && process.argv[fileArg + 1]) {
      data = readFileSync(process.argv[fileArg + 1] as string)
    } else {
      sourceUrl = await findLatestFileUrl()
      console.log(`Скачиваю ${sourceUrl}`)
      data = await download(sourceUrl)
    }
  } catch (e) {
    console.error(`Не удалось получить файл Росстата: ${(e as Error).message}`)
    console.error('Цены не изменены. Можно скачать файл вручную и запустить с --file путь.xlsx')
    process.exit(1)
  }

  const book = readXlsx(data)
  const sheets = book.sheetNames
    .map((name) => ({ name, period: parseSheetName(name) }))
    .filter(
      (s): s is { name: string; period: { month: number; year: number } } => s.period !== null,
    )
    .sort((a, b) => b.period.year * 100 + b.period.month - (a.period.year * 100 + a.period.month))
  const latest = sheets[0]
  if (!latest) throw new Error('В файле нет листов вида «10(2026)»')

  const table = parseRosstatSheet(book.rows(latest.name))
  const products = JSON.parse(readFileSync(join(DATA, 'products.json'), 'utf8')) as ProductRef[]
  const manual = parseManualCsv(readFileSync(join(DATA, 'prices-manual.csv'), 'utf8'))
  const built = buildPrices(table, products, manual)

  writeFileSync(join(DATA, 'regions.json'), JSON.stringify(built.regions, null, 2) + '\n')
  writeFileSync(join(DATA, 'prices.csv'), toCsv(built.rows))
  const month = monthLabel(latest.period.month, latest.period.year)
  writeFileSync(
    join(DATA, 'prices-meta.json'),
    JSON.stringify(
      {
        source: 'Росстат, средние потребительские цены по субъектам РФ',
        url: sourceUrl,
        month,
        updated: new Date().toISOString().slice(0, 10),
        defaultRegion: '643',
      },
      null,
      2,
    ) + '\n',
  )
  const filled = new Set(built.warnings).size
  console.log(
    `Готово: ${built.regions.length} регионов, ${products.length} товаров, цены за ${month}.`,
  )
  if (filled)
    console.log(
      `Цен не хватило в ${filled} случаях — подставлена цена по России с поправкой на регион.`,
    )
}

main().catch((e: Error) => {
  console.error(e.message)
  process.exit(1)
})
