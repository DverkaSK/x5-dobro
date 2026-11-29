import { describe, expect, it } from 'vitest'
import { catalog } from '../data'
import { numberWords, spokenItem, spokenRub, spokenTake } from './spoken'

/** То, на чём спотыкается синтез речи: цифры, значки, сокращения единиц. */
const UNREADABLE = /[\d₽×]|\s(г|кг|мл|л|шт)[\s.,]/

describe('фразы для голоса', () => {
  it('числа словами', () => {
    expect(numberWords(880)).toBe('восемьсот восемьдесят')
    expect(numberWords(2000)).toBe('две тысячи')
    expect(numberWords(1001)).toBe('одна тысяча один')
    expect(numberWords(15)).toBe('пятнадцать')
    expect(numberWords(2, 'f')).toBe('две')
  })

  it('рубли с правильной формой слова', () => {
    expect(spokenRub(880)).toBe('восемьсот восемьдесят рублей')
    expect(spokenRub(1)).toBe('один рубль')
    expect(spokenRub(2)).toBe('два рубля')
    expect(spokenRub(11)).toBe('одиннадцать рублей')
    expect(spokenRub(5000)).toBe('пять тысяч рублей')
    expect(spokenRub(1234.6)).toBe('одна тысяча двести тридцать пять рублей')
  })

  it('сколько взять — в нужном роде и падеже', () => {
    expect(spokenTake('пачка 900 г', 1)).toBe('Возьмите одну пачку. В пачке девятьсот граммов.')
    expect(spokenTake('пачка 900 г', 2)).toBe('Возьмите две пачки. В пачке девятьсот граммов.')
    expect(spokenTake('пакет 1 кг', 5)).toBe('Возьмите пять пакетов. В пакете один килограмм.')
    expect(spokenTake('бутылка 1,5 л', 1)).toBe('Возьмите одну бутылку. В бутылке полтора литра.')
    expect(spokenTake('10 штук', 1)).toBe('Возьмите одну упаковку. В упаковке десять штук.')
    expect(spokenTake('1 штука', 3)).toBe('Возьмите три штуки.')
    expect(spokenTake('1 кочан', 1)).toBe('Возьмите один кочан.')
    expect(spokenTake('половинка, около 1,5 кг', 1)).toBe(
      'Возьмите одну половинку. В половинке примерно полтора килограмма.',
    )
  })

  it('каждый товар каталога читается словами, без цифр и сокращений', () => {
    for (const p of catalog.products) {
      const dept = catalog.deptById.get(p.dept)?.name
      for (const qty of [1, 2, 5]) {
        const text = spokenItem(p.name, p.pack, qty, dept)
        expect(text, `${p.id}: ${text}`).not.toMatch(UNREADABLE)
      }
    }
  })

  it('товар в магазине: название, сколько взять, отдел', () => {
    expect(spokenItem('Гречка', 'пачка 900 г', 2, 'Крупы и макароны')).toBe(
      'Гречка. Возьмите две пачки. В пачке девятьсот граммов. Ищите в отделе «Крупы и макароны».',
    )
  })
})
