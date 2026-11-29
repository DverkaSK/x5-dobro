import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { STORE_COUNTS } from './FundPage'

describe('страница для фонда', () => {
  it('числа магазинов совпадают с картой', () => {
    const data = JSON.parse(readFileSync('public/data/stores.json', 'utf8')) as {
      stores: unknown[][]
    }
    expect(STORE_COUNTS.stores).toBe(data.stores.length)
    expect(STORE_COUNTS.blocked).toBe(data.stores.filter((s) => s[6]).length)
  })
})
