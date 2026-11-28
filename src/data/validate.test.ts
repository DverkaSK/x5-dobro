import { describe, expect, it } from 'vitest'
import { parsePricesCsv, validateBundle, type RawBundle } from './validate'

const base = (): RawBundle => ({
  departments: [{ id: 'krupy', name: 'Крупы', order: 1 }],
  products: [
    {
      id: 'grechka',
      name: 'Гречка',
      pack: 'пачка 900 г',
      dept: 'krupy',
      storage: 'shelf',
      longLife: true,
      protein: false,
      substitutes: ['ris'],
      img: 'grechka.svg',
    },
    {
      id: 'ris',
      name: 'Рис',
      pack: 'пачка 900 г',
      dept: 'krupy',
      storage: 'shelf',
      longLife: true,
      protein: false,
      substitutes: [],
      img: 'ris.svg',
    },
  ],
  dishes: [
    {
      id: 'kasha',
      name: 'Каша',
      servings: 2,
      difficulty: 'easy',
      equipment: ['stove'],
      img: 'kasha.svg',
      prostoSlug: 'otvarnaya-grechka',
      items: [{ product: 'grechka', packs: 0.2 }],
    },
  ],
  regions: [{ id: '643', name: 'Россия в среднем' }],
  pricesCsv: 'region,product,price\n643,grechka,83\n643,ris,113\n',
  pricesMeta: {
    source: 'Росстат',
    url: 'https://rosstat.gov.ru/',
    month: 'октябрь 2026',
    updated: '2026-11-28',
    defaultRegion: '643',
  },
  texts: { a: 'б' },
  chains: {
    chains: [{ id: '5ka', name: 'Пятёрочка', partial: true, hotline: '8 800 555-55-05' }],
    nominals: [2000],
    exceptionsUrl: 'https://example.org/x.pdf',
  },
  productImages: ['grechka.svg', 'ris.svg'],
  dishImages: ['kasha.svg'],
})

describe('validateBundle', () => {
  it('корректные данные — без ошибок', () => {
    expect(validateBundle(base())).toEqual([])
  })

  it('блюдо ссылается на несуществующий товар', () => {
    const b = base()
    ;(b.dishes as { items: { product: string }[] }[])[0]!.items[0]!.product = 'pshono'
    expect(validateBundle(b)).toEqual([
      expect.stringMatching(/блюде «kasha» товар «pshono» не найден/),
    ])
  })

  it('нет цены товара для региона', () => {
    const b = base()
    b.pricesCsv = 'region,product,price\n643,grechka,83\n'
    expect(validateBundle(b).join('\n')).toMatch(/нет цены товара «ris»/)
  })

  it('нет картинки товара', () => {
    const b = base()
    b.productImages = ['grechka.svg']
    expect(validateBundle(b).join('\n')).toMatch(/нет картинки .*ris\.svg/)
  })

  it('неверный формат поля называет запись', () => {
    const b = base()
    ;(b.products as { storage: string }[])[1]!.storage = 'шкаф'
    expect(validateBundle(b).join('\n')).toMatch(
      /products\.json: запись №2 \(«ris»\), поле storage/,
    )
  })

  it('неверный slug рецепта', () => {
    const b = base()
    ;(b.dishes as { prostoSlug: string }[])[0]!.prostoSlug = 'https://evil.example/x'
    expect(validateBundle(b).join('\n')).toMatch(/dishes\.json/)
  })

  it('дубли идентификаторов', () => {
    const b = base()
    ;(b.products as { id: string }[])[1]!.id = 'grechka'
    expect(validateBundle(b).join('\n')).toMatch(/«grechka» встречается дважды/)
  })
})

describe('parsePricesCsv', () => {
  it('неверный заголовок', () => {
    expect(parsePricesCsv('a,b,c\n1,2,3').errors[0]).toMatch(/первая строка/)
  })
})
