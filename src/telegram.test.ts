import { describe, expect, it } from 'vitest'
import { compressToEncodedURIComponent } from 'lz-string'
import { fromStartParam, startHash, telegramPlanLink, toStartParam } from './telegram'

describe('Telegram: ссылки t.me/<бот>?startapp=…', () => {
  it('код списка переживает ограничения startapp и восстанавливается без потерь', () => {
    const code = compressToEncodedURIComponent(
      JSON.stringify({ v: 1, d: [['oladi', 2]], x: '$+_' }),
    )
    const param = toStartParam(code)
    expect(param).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(fromStartParam(param)).toBe(code)
    expect(fromStartParam(toStartParam('a_p$+__u'))).toBe('a_p$+__u')
  })

  it('параметр запуска открывает нужный экран', () => {
    expect(startHash(undefined)).toBe('#/')
    expect(startHash('curator')).toBe('#/curator')
    expect(startHash('tour')).toBe('#/demo/tour')
    expect(startHash('dish_oladi')).toBe('#/dish/oladi')
    expect(startHash('p_' + toStartParam('AB+C$'))).toBe('#/p/AB+C$')
    expect(startHash('чтото')).toBe('#/')
  })

  it('слишком длинный список — обычная ссылка на сайт', () => {
    expect(telegramPlanLink('abc', 'https://site/#/p/abc')).toBe(
      'https://t.me/yasnaya_pokupka_bot?startapp=p_abc',
    )
    expect(telegramPlanLink('a'.repeat(600), 'https://site/#/p/x')).toBe('https://site/#/p/x')
  })
})
