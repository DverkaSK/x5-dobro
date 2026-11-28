import { describe, expect, it } from 'vitest'
import { href, parseHash } from './router'

describe('parseHash', () => {
  it('пустой hash — главная', () => {
    expect(parseHash('')).toMatchObject({ name: '' })
    expect(parseHash('#/')).toMatchObject({ name: '' })
  })
  it('маршрут с параметром и query', () => {
    const r = parseHash('#/dish/otvarnaya-grechka?demo=1')
    expect(r.name).toBe('dish')
    expect(r.param).toBe('otvarnaya-grechka')
    expect(r.query.get('demo')).toBe('1')
  })
  it('href кодирует параметр', () => {
    expect(href('dish', 'a b')).toBe('#/dish/a%20b')
    expect(parseHash(href('dish', 'a b')).param).toBe('a b')
  })
})
