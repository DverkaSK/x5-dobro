/**
 * Фразы для голоса. Синтез речи плохо читает «2 × пачка 900 г» и «880 ₽»:
 * здесь числа пишутся словами в нужном роде и падеже, без сокращений и значков.
 */

type Gender = 'm' | 'f'

const ONES = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять']
const ONES_F = ['', 'одна', 'две']
const TEENS = [
  'десять',
  'одиннадцать',
  'двенадцать',
  'тринадцать',
  'четырнадцать',
  'пятнадцать',
  'шестнадцать',
  'семнадцать',
  'восемнадцать',
  'девятнадцать',
]
const TENS = [
  '',
  '',
  'двадцать',
  'тридцать',
  'сорок',
  'пятьдесят',
  'шестьдесят',
  'семьдесят',
  'восемьдесят',
  'девяносто',
]
const HUNDREDS = [
  '',
  'сто',
  'двести',
  'триста',
  'четыреста',
  'пятьсот',
  'шестьсот',
  'семьсот',
  'восемьсот',
  'девятьсот',
]

/** Форма слова для числа: 1 пачка, 2 пачки, 5 пачек. */
export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10
  const dd = n % 100
  if (dd >= 11 && dd <= 14) return many
  if (d === 1) return one
  if (d >= 2 && d <= 4) return few
  return many
}

function below1000(n: number, g: Gender): string[] {
  const out = [HUNDREDS[Math.floor(n / 100)]!]
  const r = n % 100
  if (r >= 10 && r < 20) out.push(TEENS[r - 10]!)
  else {
    out.push(TENS[Math.floor(r / 10)]!)
    const d = r % 10
    out.push(g === 'f' && d <= 2 ? ONES_F[d]! : ONES[d]!)
  }
  return out
}

/** Целое число словами (именительный падеж): 880 → «восемьсот восемьдесят». */
export function numberWords(n: number, g: Gender = 'm'): string {
  n = Math.round(Math.abs(n))
  if (n === 0) return 'ноль'
  if (n >= 1_000_000) return String(n)
  const th = Math.floor(n / 1000)
  const words = th ? [...below1000(th, 'f'), plural(th, 'тысяча', 'тысячи', 'тысяч')] : []
  words.push(...below1000(n % 1000, g))
  return words.filter(Boolean).join(' ')
}

/** Сумма в рублях словами: 880 → «восемьсот восемьдесят рублей». */
export function spokenRub(n: number): string {
  const r = Math.round(Math.abs(n))
  return `${numberWords(r)} ${plural(r, 'рубль', 'рубля', 'рублей')}`
}

/** Упаковка: формы слова. acc — «возьмите одну пачку», prep — «в пачке». */
interface Noun {
  g: Gender
  acc: string
  few: string
  many: string
  prep: string
}

const n = (g: Gender, acc: string, few: string, many: string, prep: string): Noun => ({
  g,
  acc,
  few,
  many,
  prep,
})

const CONTAINERS: Record<string, Noun> = {
  пачка: n('f', 'пачку', 'пачки', 'пачек', 'пачке'),
  пакет: n('m', 'пакет', 'пакета', 'пакетов', 'пакете'),
  пакетик: n('m', 'пакетик', 'пакетика', 'пакетиков', 'пакетике'),
  бутылка: n('f', 'бутылку', 'бутылки', 'бутылок', 'бутылке'),
  банка: n('f', 'банку', 'банки', 'банок', 'банке'),
  баночка: n('f', 'баночку', 'баночки', 'баночек', 'баночке'),
  батон: n('m', 'батон', 'батона', 'батонов', 'батоне'),
  сетка: n('f', 'сетку', 'сетки', 'сеток', 'сетке'),
  лоток: n('m', 'лоток', 'лотка', 'лотков', 'лотке'),
  пучок: n('m', 'пучок', 'пучка', 'пучков', 'пучке'),
  связка: n('f', 'связку', 'связки', 'связок', 'связке'),
  кусок: n('m', 'кусок', 'куска', 'кусков', 'куске'),
  нарезка: n('f', 'нарезку', 'нарезки', 'нарезок', 'нарезке'),
  головка: n('f', 'головку', 'головки', 'головок', 'головке'),
  корень: n('m', 'корень', 'корня', 'корней', 'корне'),
  стаканчик: n('m', 'стаканчик', 'стаканчика', 'стаканчиков', 'стаканчике'),
  упаковка: n('f', 'упаковку', 'упаковки', 'упаковок', 'упаковке'),
  половинка: n('f', 'половинку', 'половинки', 'половинок', 'половинке'),
  кочан: n('m', 'кочан', 'кочана', 'кочанов', 'кочане'),
  штука: n('f', 'штуку', 'штуки', 'штук', 'штуке'),
}

/** Что лежит в упаковке поштучно: «10 штук», «25 пакетиков». */
const PIECES: Record<string, [string, string, string]> = {
  штука: ['штука', 'штуки', 'штук'],
  штуки: ['штука', 'штуки', 'штук'],
  штук: ['штука', 'штуки', 'штук'],
  пакетиков: ['пакетик', 'пакетика', 'пакетиков'],
}

const UNITS: Record<string, [string, string, string]> = {
  г: ['грамм', 'грамма', 'граммов'],
  кг: ['килограмм', 'килограмма', 'килограммов'],
  мл: ['миллилитр', 'миллилитра', 'миллилитров'],
  л: ['литр', 'литра', 'литров'],
}

/** «Возьмите» + сколько: одну пачку, две пачки, пять пачек. */
function countAcc(q: number, noun: Noun): string {
  let num = numberWords(q, noun.g)
  if (noun.g === 'f') num = num.replace(/одна$/, 'одну')
  return `${num} ${plural(q, noun.acc, noun.few, noun.many)}`
}

/** «900 г» → «девятьсот граммов», «1,5 л» → «полтора литра». */
function amount(value: string, unit: string): string {
  const forms = UNITS[unit]
  if (!forms) throw new Error(`Неизвестная единица «${unit}»`)
  if (value === '1,5') return `полтора ${forms[1]}`
  if (!/^\d+$/.test(value)) throw new Error(`Не умею читать число «${value}»`)
  const v = Number(value)
  return `${numberWords(v)} ${plural(v, ...forms)}`
}

/**
 * Сколько взять, словами: qty упаковок вида pack.
 * «пачка 900 г», 2 → «Возьмите две пачки. В пачке девятьсот граммов.»
 * Неизвестный вид упаковки — ошибка: тест проверяет каждый товар каталога.
 */
export function spokenTake(pack: string, qty: number): string {
  // «1 штука», «1 кочан»: берём qty штук.
  let m = /^1 (\S+)$/.exec(pack)
  if (m) {
    const noun = CONTAINERS[m[1]!]
    if (!noun) throw new Error(`Неизвестная упаковка «${pack}»`)
    return `Возьмите ${countAcc(qty, noun)}.`
  }
  // «10 штук», «25 пакетиков»: упаковка с несколькими штуками внутри.
  m = /^(\d+) (\S+)$/.exec(pack)
  if (m) {
    const forms = PIECES[m[2]!]
    if (!forms) throw new Error(`Неизвестная упаковка «${pack}»`)
    const k = Number(m[1])
    const box = CONTAINERS['упаковка']!
    return `Возьмите ${countAcc(qty, box)}. В ${box.prep} ${numberWords(k)} ${plural(k, ...forms)}.`
  }
  // «пачка 900 г», «половинка, около 1,5 кг».
  m = /^(\S+?),? (около )?(\d+(?:,\d+)?) (\S+)$/.exec(pack)
  if (m) {
    const noun = CONTAINERS[m[1]!]
    if (!noun) throw new Error(`Неизвестная упаковка «${pack}»`)
    const about = m[2] ? 'примерно ' : ''
    return `Возьмите ${countAcc(qty, noun)}. В ${noun.prep} ${about}${amount(m[3]!, m[4]!)}.`
  }
  throw new Error(`Не умею читать упаковку «${pack}»`)
}

/** Фраза для товара в магазине. */
export function spokenItem(name: string, pack: string, qty: number, dept?: string): string {
  const where = dept ? ` Ищите в отделе «${dept}».` : ''
  return `${name}. ${spokenTake(pack, qty)}${where}`
}
