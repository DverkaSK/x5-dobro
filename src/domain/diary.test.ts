import { describe, expect, it } from 'vitest'
import { inPeriod, report, toCsv, weekStart, type DiaryEntry } from './diary'

const entries: DiaryEntry[] = [
  { date: '2026-11-02', steps: { choose: 'help', collect: 'help', pay: 'hint', cook: 'help' } },
  { date: '2026-11-05', steps: { choose: 'hint', collect: 'self', pay: 'hint' } },
  { date: '2026-11-12', steps: { choose: 'self', collect: 'self', pay: 'self', cook: 'hint' } },
  { date: '2026-12-01', steps: { choose: 'self' } },
]

describe('дневник', () => {
  it('неделя начинается с понедельника', () => {
    expect(weekStart('2026-11-05')).toBe('2026-11-02')
    expect(weekStart('2026-11-02')).toBe('2026-11-02')
    expect(weekStart('2026-11-08')).toBe('2026-11-02')
  })

  it('отчёт за ноябрь: походы, доля самостоятельных шагов, рост по неделям', () => {
    const r = report(inPeriod(entries, '2026-11-01', '2026-11-30'))
    expect(r.trips).toBe(3)
    expect(r.selfShare).toBeCloseTo(4 / 11)
    expect(r.byWeek.map((w) => w.week)).toEqual(['2026-11-02', '2026-11-09'])
    expect(r.byWeek[0]!.selfShare).toBeCloseTo(1 / 7)
    expect(r.byWeek[1]!.selfShare).toBeCloseTo(3 / 4)
    expect(r.byStep.collect).toEqual({ self: 2, hint: 0, help: 1 })
  })

  it('пустой дневник', () => {
    expect(report([])).toMatchObject({ trips: 0, selfShare: 0, byWeek: [] })
  })

  it('CSV открывается в Excel: BOM и точка с запятой', () => {
    const csv = toCsv(entries.slice(0, 1))
    expect(csv.startsWith('﻿Дата;Выбрать блюдо')).toBe(true)
    expect(csv).toContain('2026-11-02;с помощью;с помощью;с подсказкой;с помощью;;')
  })
})
