import { describe, expect, it } from 'vitest'
import { reorder } from './DeptOrder'

describe('перестановка отделов', () => {
  const o = ['a', 'b', 'c', 'd']
  it('до цели', () => expect(reorder(o, ['d'], 'b', 'before')).toEqual(['a', 'd', 'b', 'c']))
  it('после цели', () => expect(reorder(o, ['a'], 'c', 'after')).toEqual(['b', 'c', 'a', 'd']))
  it('неизвестная цель — без изменений', () => expect(reorder(o, ['a'], 'x', 'before')).toEqual(o))
})
