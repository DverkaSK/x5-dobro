import { describe, expect, it } from 'vitest'
import { checkText, sentences, wordCount } from './plain-language'

describe('ясный язык', () => {
  it('короткие предложения проходят', () => {
    expect(checkText('k', 'Хватает. Останется {left}')).toEqual([])
  })

  it('длинное предложение — замечание', () => {
    const long =
      'Пожалуйста возьмите с полки самую большую пачку гречки которую вы только сможете там найти сегодня'
    expect(checkText('k', long)[0]!.message).toMatch(/длиннее 12 слов/)
  })

  it('порог можно поднять для текстов куратора', () => {
    const long =
      'Пожалуйста возьмите с полки самую большую пачку гречки которую вы только сможете там найти сегодня'
    expect(checkText('k', long, 25)).toEqual([])
  })

  it('запрещённые сокращения', () => {
    expect(checkText('k', 'Возьмите 2 шт. молока')[0]!.message).toMatch(/«шт\.»/)
    expect(checkText('k', 'Цена 100 руб.')[0]!.message).toMatch(/«руб\.»/)
    expect(checkText('k', 'Пачка 900 г')).toEqual([])
  })

  it('канцелярит', () => {
    expect(checkText('k', 'Необходимо приобрести продукты')).toHaveLength(2)
  })

  it('точки внутри кавычек не делят предложение', () => {
    expect(sentences('Скажите: «Оплачу. Сертификатом». Хорошо.')).toHaveLength(2)
  })

  it('подстановки считаются одним словом', () => {
    expect(wordCount(sentences('Покупки: {total}')[0]!)).toBe(2)
  })
})
