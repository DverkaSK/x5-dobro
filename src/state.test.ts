import { describe, expect, it } from 'vitest'
import { initialState, reducer, type State } from './state'

const withDish = (id: string): State =>
  reducer(
    { ...initialState(), plan: { ...initialState().plan, dishes: [], removed: [] } },
    {
      type: 'toggleDish',
      id,
    },
  )

describe('убранные продукты', () => {
  it('убрали все продукты блюда — блюдо снято, «убранные» очищены', () => {
    let s = withDish('otvarnaya-grechka')
    for (const product of ['grechka', 'maslo-sliv', 'sol'])
      s = reducer(s, { type: 'remove', product })
    expect(s.plan.dishes).toEqual([])
    expect(s.plan.removed).toEqual([])
  })

  it('убрали часть — блюдо остаётся, убранное можно вернуть', () => {
    let s = withDish('otvarnaya-grechka')
    s = reducer(s, { type: 'remove', product: 'sol' })
    expect(s.plan.dishes.map((d) => d.id)).toEqual(['otvarnaya-grechka'])
    expect(s.plan.removed).toEqual(['sol'])
    s = reducer(s, { type: 'restore', product: 'sol' })
    expect(s.plan.removed).toEqual([])
  })

  it('выбрали блюдо снова — его продукты больше не «убраны»', () => {
    let s = withDish('otvarnaya-grechka')
    s = reducer(s, { type: 'remove', product: 'sol' })
    s = reducer(s, { type: 'toggleDish', id: 'otvarnaya-grechka' })
    s = reducer(s, { type: 'dishTimes', id: 'otvarnaya-grechka', times: 2 })
    expect(s.plan.removed).toEqual([])
  })
})

describe('«Вернуть» сразу после «Убрать»', () => {
  it('возвращает продукт, а после последнего продукта — и блюдо', () => {
    let s = withDish('otvarnaya-grechka')
    const before = s.plan
    s = reducer(s, { type: 'remove', product: 'grechka' })
    s = reducer(s, { type: 'remove', product: 'maslo-sliv' })
    const afterTwo = s.plan
    s = reducer(s, { type: 'remove', product: 'sol' })
    expect(s.plan.dishes).toEqual([])
    s = reducer(s, { type: 'undoRemove' })
    expect(s.plan).toEqual(afterTwo)
    expect(s.lastRemoved).toBeNull()
    expect(before.dishes).toHaveLength(1)
  })

  it('после другого изменения списка отмена не предлагается', () => {
    let s = withDish('otvarnaya-grechka')
    s = reducer(s, { type: 'remove', product: 'sol' })
    s = reducer(s, { type: 'setQty', product: 'grechka', qty: 3 })
    expect(s.lastRemoved).toBeNull()
  })
})
