/** Дневник самостоятельности. Хранится только на устройстве. */

export const STEPS = ['choose', 'collect', 'pay', 'cook'] as const
export type Step = (typeof STEPS)[number]
export type Help = 'self' | 'hint' | 'help'

export interface DiaryEntry {
  /** Дата в формате ГГГГ-ММ-ДД. */
  date: string
  steps: Partial<Record<Step, Help>>
  /** Сколько товаров куплено, примерная сумма — без персональных данных. */
  items?: number
  sum?: number
}

export interface DiaryReport {
  trips: number
  /** Доля шагов «сам» среди всех отмеченных шагов, 0…1. */
  selfShare: number
  byWeek: { week: string; selfShare: number; trips: number }[]
  byStep: Record<Step, { self: number; hint: number; help: number }>
}

/** Понедельник недели для даты ГГГГ-ММ-ДД. */
export function weekStart(date: string): string {
  const d = new Date(`${date}T12:00:00Z`)
  const day = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - day)
  return d.toISOString().slice(0, 10)
}

export function inPeriod(entries: DiaryEntry[], from: string, to: string): DiaryEntry[] {
  return entries
    .filter((e) => e.date >= from && e.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function report(entries: DiaryEntry[]): DiaryReport {
  const byStep = Object.fromEntries(
    STEPS.map((s) => [s, { self: 0, hint: 0, help: 0 }]),
  ) as DiaryReport['byStep']
  const weeks = new Map<string, { self: number; all: number; trips: number }>()
  let self = 0
  let all = 0
  for (const e of entries) {
    const w = weeks.get(weekStart(e.date)) ?? { self: 0, all: 0, trips: 0 }
    w.trips += 1
    for (const step of STEPS) {
      const h = e.steps[step]
      if (!h) continue
      byStep[step][h] += 1
      all += 1
      w.all += 1
      if (h === 'self') {
        self += 1
        w.self += 1
      }
    }
    weeks.set(weekStart(e.date), w)
  }
  return {
    trips: entries.length,
    selfShare: all ? self / all : 0,
    byWeek: [...weeks.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, w]) => ({ week, trips: w.trips, selfShare: w.all ? w.self / w.all : 0 })),
    byStep,
  }
}

const HELP_LABEL: Record<Help, string> = { self: 'сам', hint: 'с подсказкой', help: 'с помощью' }
const STEP_LABEL: Record<Step, string> = {
  choose: 'Выбрать блюдо',
  collect: 'Собрать корзину',
  pay: 'Оплатить на кассе',
  cook: 'Приготовить',
}

export function toCsv(entries: DiaryEntry[]): string {
  const head = ['Дата', ...STEPS.map((s) => STEP_LABEL[s]), 'Товаров', 'Сумма, ₽']
  const rows = entries.map((e) => [
    e.date,
    ...STEPS.map((s) => (e.steps[s] ? HELP_LABEL[e.steps[s]] : '')),
    e.items ?? '',
    e.sum ?? '',
  ])
  // Точка с запятой и BOM — чтобы Excel открыл кириллицу и колонки без настройки.
  return '﻿' + [head, ...rows].map((r) => r.join(';')).join('\r\n') + '\r\n'
}

export { HELP_LABEL, STEP_LABEL }
