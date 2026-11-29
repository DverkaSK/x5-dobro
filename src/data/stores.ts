import type { ChainId } from '../domain/types'

/** Магазин из public/data/stores.json (OpenStreetMap + список исключений X5). */
export interface StoreRow {
  id: string
  lat: number
  lon: number
  chain: ChainId
  street: string
  house: string
  city: string
  blocked: boolean
}

type Raw = [number, number, 0 | 1, string, string, string, 0 | 1]

export interface StoresData {
  checked: string
  stores: StoreRow[]
  /** Адреса из списка X5, которых нет на карте OSM. */
  blockedElsewhere: string[]
}

const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е')

let cache: Promise<StoresData> | null = null

/** Загружает список магазинов один раз. Файл лежит на этом же сайте — чужих серверов нет. */
export function loadStores(): Promise<StoresData> {
  if (!cache) {
    cache = fetch('./data/stores.json')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json() as Promise<{ checked: string; stores: Raw[]; blockedElsewhere?: string[] }>
      })
      .then((d): StoresData => ({
        checked: d.checked,
        blockedElsewhere: d.blockedElsewhere ?? [],
        stores: d.stores.map(([lat, lon, chain, street, house, city, blocked]): StoreRow => ({
          id: `${lat},${lon},${chain}`,
          lat,
          lon,
          chain: chain === 0 ? '5ka' : 'perek',
          street,
          house,
          city,
          blocked: blocked === 1,
        })),
      }))
      .catch((e) => {
        cache = null
        throw e
      })
  }
  return cache as Promise<StoresData>
}

/** Адреса из списка X5, где есть все слова запроса (кроме короткого запроса из одного слова). */
export function searchBlockedAddresses(addresses: string[], query: string, limit = 5): string[] {
  const words = fold(query)
    .split(/[\s,.]+/)
    .filter((w) => w.length > 0)
  if (words.length < 2) return []
  return addresses.filter((a) => words.every((w) => fold(a).includes(w))).slice(0, limit)
}

export function storeAddress(s: Pick<StoreRow, 'street' | 'house'>): string {
  return [s.street, s.house].filter(Boolean).join(', ')
}

/** Поиск по словам: «тула ленина 20» находит магазины, где есть все слова. */
export function searchStores(stores: StoreRow[], query: string, limit = 30): StoreRow[] {
  const words = fold(query)
    .split(/[\s,.]+/)
    .filter((w) => w.length > 0)
  if (words.length === 0) return []
  const out: StoreRow[] = []
  for (const s of stores) {
    const hay = fold(`${s.city} ${s.street} ${s.house}`)
    if (words.every((w) => hay.includes(w))) {
      out.push(s)
      if (out.length >= limit) break
    }
  }
  return out
}

/**
 * Середина найденного: медиана широт и долгот. Один магазин с ошибкой в адресе
 * (например, «Санкт-Петербург» посреди Новгородской области) её не сдвигает.
 */
export function medianPoint(stores: StoreRow[]): { lat: number; lon: number } | null {
  if (stores.length === 0) return null
  const mid = (xs: number[]) => {
    const v = [...xs].sort((a, b) => a - b)
    return v[Math.floor(v.length / 2)]!
  }
  return { lat: mid(stores.map((x) => x.lat)), lon: mid(stores.map((x) => x.lon)) }
}

export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dy = (a.lat - b.lat) * 111_320
  const dx = (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(dx, dy)
}

export function nearestStores(
  stores: StoreRow[],
  me: { lat: number; lon: number },
  limit = 25,
): StoreRow[] {
  return stores
    .map((s) => ({ s, d: distanceM(me, s) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((x) => x.s)
}
