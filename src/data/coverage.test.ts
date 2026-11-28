import { describe, expect, it } from 'vitest'
import dishes from '../../data/dishes.json'
import prosto from '../../scripts/fixtures/prosto-recipes.json'

describe('покрытие «Ясных рецептов»', () => {
  it('для каждого рецепта prosto.food.ru есть блюдо с тем же адресом', () => {
    const ids = new Set(dishes.map((d) => d.id))
    const slugs = new Set(dishes.map((d) => (d as { prostoSlug?: string }).prostoSlug))
    const missing = prosto.recipes.filter((r) => !ids.has(r) || !slugs.has(r))
    expect(missing).toEqual([])
  })
})
