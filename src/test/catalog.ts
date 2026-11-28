import { makeCatalog } from '../data'
import type { Product } from '../data/schema'

const p = (id: string, dept: string, extra: Partial<Product> = {}): Product => ({
  id,
  name: id,
  pack: 'пачка',
  dept,
  storage: 'shelf',
  longLife: false,
  protein: false,
  substitutes: [],
  img: `${id}.svg`,
  ...extra,
})

const basePrices: Record<string, number> = {
  grechka: 80,
  ris: 110,
  makarony: 60,
  yaytsa: 110,
  moloko: 100,
  pomidory: 100,
  ryba: 280,
  tushenka: 240,
}

/** Маленький каталог с известными ценами для тестов. */
export const testCatalog = makeCatalog({
  departments: [
    { id: 'ovoshchi', name: 'Овощи', order: 1 },
    { id: 'krupy', name: 'Крупы', order: 2 },
    { id: 'moloko', name: 'Молоко', order: 3 },
    { id: 'zamorozka', name: 'Заморозка', order: 4 },
  ],
  products: [
    p('grechka', 'krupy', { longLife: true, substitutes: ['ris', 'makarony'] }),
    p('ris', 'krupy', { longLife: true }),
    p('makarony', 'krupy', { longLife: true }),
    p('yaytsa', 'moloko', { protein: true }),
    p('moloko', 'moloko', { storage: 'fridge', protein: true }),
    p('pomidory', 'ovoshchi'),
    p('ryba', 'zamorozka', { storage: 'freezer', protein: true }),
    p('tushenka', 'krupy', { longLife: true, protein: true }),
  ],
  dishes: [
    {
      id: 'kasha',
      name: 'Каша',
      servings: 2,
      difficulty: 'easy',
      equipment: ['stove'],
      img: 'k.svg',
      prostoSlug: 'otvarnaya-grechka',
      items: [
        { product: 'grechka', packs: 0.2 },
        { product: 'moloko', packs: 0.3 },
      ],
    },
    {
      id: 'omlet',
      name: 'Омлет',
      servings: 2,
      difficulty: 'medium',
      equipment: ['stove'],
      img: 'o.svg',
      items: [
        { product: 'yaytsa', packs: 0.4 },
        { product: 'moloko', packs: 0.1 },
        { product: 'pomidory', packs: 0.4 },
      ],
    },
    {
      id: 'salat',
      name: 'Салат',
      servings: 2,
      difficulty: 'easy',
      equipment: [],
      img: 's.svg',
      items: [
        { product: 'pomidory', packs: 0.4 },
        { product: 'yaytsa', packs: 0.6 },
      ],
    },
  ],
  regions: [
    { id: '643', name: 'Россия' },
    { id: '22', name: 'Нижегородская' },
  ],
  pricesMeta: {
    source: 'тест',
    url: 'https://example.org/',
    month: 'октябрь 2026',
    updated: '2026-11-28',
    defaultRegion: '643',
  },
  chains: {
    chains: [
      { id: '5ka', name: 'Пятёрочка', partial: true, hotline: '8 800 555-55-05' },
      { id: 'perek', name: 'Перекрёсток', partial: false, hotline: '8 800 200-95-55' },
    ],
    nominals: [2000, 5000],
    exceptionsUrl: 'https://example.org/x.pdf',
  },
  pricesCsv: [
    'region,product,price',
    ...Object.entries(basePrices).flatMap(([id, price]) => [
      `643,${id},${price}`,
      `22,${id},${Math.round(price * 0.9)}`,
    ]),
  ].join('\n'),
})
