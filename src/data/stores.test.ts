import { describe, expect, it } from 'vitest'
import { distanceM, medianPoint, nearestStores, searchBlockedAddresses, searchStores, storeAddress, type StoreRow } from './stores'

const row = (p: Partial<StoreRow>): StoreRow => ({
  id: `${p.lat},${p.lon}`,
  lat: 0,
  lon: 0,
  chain: '5ka',
  street: '',
  house: '',
  city: '',
  blocked: false,
  ...p,
})

const stores = [
  row({ lat: 54.19, lon: 37.61, city: 'Тула', street: 'ул. Ленина', house: '20' }),
  row({ lat: 54.2, lon: 37.62, city: 'Тула', street: 'ул. Советская', house: '5', blocked: true }),
  row({ lat: 55.75, lon: 37.61, city: 'Москва', street: 'ул. Ленина', house: '3', chain: 'perek' }),
  row({ lat: 53.2, lon: 45.0, city: 'Пенза', street: 'ул. Сурикова', house: '1' }),
]

describe('магазины', () => {
  it('ищет по всем словам, без учёта регистра и буквы ё', () => {
    expect(searchStores(stores, 'тула ленина').map((s) => s.house)).toEqual(['20'])
    expect(searchStores(stores, 'ЛЕНИНА').length).toBe(2)
    expect(searchStores(stores, '   ')).toEqual([])
  })

  it('сортирует ближайшие по расстоянию', () => {
    const me = { lat: 54.195, lon: 37.615 }
    const near = nearestStores(stores, me, 2)
    expect(near.map((s) => s.city)).toEqual(['Тула', 'Тула'])
    expect(distanceM(me, near[0]!)).toBeLessThan(1000)
  })

  it('середина найденного не сдвигается из-за одного далёкого магазина', () => {
    const tula = searchStores(stores, 'тула')
    const far = row({ lat: 58.5, lon: 31.3, city: 'Тула', street: 'ул. Ошибочная', house: '1' })
    const mid = medianPoint([...tula, tula[0]!, far])!
    expect(mid.lat).toBeLessThan(55)
    expect(medianPoint([])).toBeNull()
  })

  it('находит адрес из списка X5, которого нет на карте', () => {
    const list = ['Тульская обл., г. Тула, ул. Ленина, 20', 'Амурская обл., г. Завитинск, ул. Красноармейская, 25А']
    expect(searchBlockedAddresses(list, 'тула ленина')).toEqual([list[0]])
    expect(searchBlockedAddresses(list, 'тула')).toEqual([])
  })

  it('адрес без пустых частей', () => {
    expect(storeAddress({ street: 'ул. Мира', house: '' })).toBe('ул. Мира')
    expect(storeAddress({ street: 'ул. Мира', house: '7' })).toBe('ул. Мира, 7')
  })
})
