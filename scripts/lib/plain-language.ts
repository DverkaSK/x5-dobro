/**
 * Проверка ясного языка для текстов покупателя.
 * Правила — по рекомендациям ясного языка: короткие предложения, без сокращений и канцелярита.
 */

export const MAX_WORDS = 12

/** Сокращения, которые нельзя использовать: человек может их не понять. */
export const FORBIDDEN_ABBR = [
  'шт.',
  'руб.',
  'уп.',
  'т.е.',
  'т. е.',
  'т.д.',
  'т. д.',
  'т.п.',
  'кол-во',
  'мин.',
  'макс.',
  'напр.',
  'др.',
]

/** Сложные и канцелярские слова и их простая замена. */
export const HARD_WORDS: Record<string, string> = {
  осуществить: 'сделать',
  осуществлять: 'делать',
  данный: 'этот',
  посредством: 'с помощью',
  является: 'это',
  необходимо: 'нужно',
  произвести: 'сделать',
  приобрести: 'купить',
  приобретение: 'покупка',
  'денежные средства': 'деньги',
  благополучатель: 'человек',
  'в целях': 'чтобы',
  'в случае если': 'если',
  функционал: 'возможности',
  авторизация: 'вход',
}

export interface Problem {
  key: string
  text: string
  message: string
}

/** Делит текст на предложения. Подстановки вида {sum} считаются одним словом. */
export function sentences(text: string): string[] {
  return text
    .replace(/\{[^}]+\}/g, 'X')
    .replace(/«[^»]*»/g, (q) => q.replace(/[.!?]/g, ''))
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function wordCount(sentence: string): number {
  return sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

export function checkText(key: string, text: string, maxWords = MAX_WORDS): Problem[] {
  const out: Problem[] = []
  for (const s of sentences(text)) {
    const n = wordCount(s)
    if (n > maxWords)
      out.push({ key, text, message: `предложение длиннее ${maxWords} слов (${n}): «${s}»` })
  }
  const lower = ` ${text.toLowerCase()} `
  for (const abbr of FORBIDDEN_ABBR) {
    const re = new RegExp(`(^|[\\s(«])${abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')
    if (re.test(lower))
      out.push({ key, text, message: `сокращение «${abbr}» — напишите слово полностью` })
  }
  for (const [word, simple] of Object.entries(HARD_WORDS)) {
    if (new RegExp(`(^|[^\\p{L}])${word}`, 'iu').test(text))
      out.push({ key, text, message: `сложное слово «${word}» — лучше «${simple}»` })
  }
  return out
}
