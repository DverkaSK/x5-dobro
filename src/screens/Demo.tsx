import { useEffect, useRef } from 'react'
import { t } from '../data'
import type { DiaryEntry } from '../domain/diary'
import type { Plan } from '../domain/types'
import { href } from '../router'
import { useStore } from '../state'
import { Screen } from '../ui/Screen'
import { startTour } from '../ui/Tour'

/** Готовый пример для жюри и для показа на занятиях: три блюда, «Пятёрочка», 2 000 ₽. */
export const demoPlan: Plan = {
  v: 1,
  chain: '5ka',
  budget: 2000,
  region: '22000000000', // Нижегородская область — там идёт пилот «Готовим будущее»
  dishes: [
    { id: 'grechka-s-tushenkoy', times: 1 },
    { id: 'yaichnitsa-s-pomidorami-i-zelenyu', times: 1 },
    { id: 'oladi', times: 1 },
  ],
  have: ['sol', 'maslo-rast'],
  extras: {},
  qty: {},
  removed: [],
  subs: {},
  trips: 1,
}

function demoDiary(): DiaryEntry[] {
  const today = new Date()
  const day = (back: number) => {
    const d = new Date(today)
    d.setDate(d.getDate() - back)
    return d.toISOString().slice(0, 10)
  }
  return [
    {
      date: day(24),
      steps: { choose: 'help', collect: 'help', pay: 'help', cook: 'help' },
      items: 9,
    },
    {
      date: day(20),
      steps: { choose: 'hint', collect: 'help', pay: 'hint', cook: 'help' },
      items: 7,
    },
    {
      date: day(13),
      steps: { choose: 'hint', collect: 'hint', pay: 'hint', cook: 'hint' },
      items: 8,
    },
    {
      date: day(9),
      steps: { choose: 'self', collect: 'hint', pay: 'self', cook: 'hint' },
      items: 6,
    },
    {
      date: day(3),
      steps: { choose: 'self', collect: 'self', pay: 'self', cook: 'hint' },
      items: 9,
    },
  ]
}

const TARGETS: Record<string, string> = {
  '': 'plan',
  plan: 'plan',
  shop: 'shop',
  checkout: 'checkout',
  curator: 'curator',
  report: 'diary',
  print: 'print',
  catalog: 'catalog',
}

/** #/demo, #/demo/shop, #/demo/checkout, #/demo/curator, #/demo/report — сразу на нужный экран; #/demo/tour — тур для жюри. */
export function Demo({ target = '' }: { target?: string }) {
  const { state, dispatch } = useStore()
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return // StrictMode запускает эффект дважды
    done.current = true
    dispatch({ type: 'replacePlan', plan: demoPlan })
    dispatch({ type: 'storeChecked' })
    if (target === 'checkout') {
      // Касса после похода: все товары взяты.
      dispatch({ type: 'demoTakeAll' })
    }
    // Пример дневника — только если своих записей нет: чужие записи не трогаем.
    if (state.diary.length === 0) {
      for (const entry of demoDiary()) dispatch({ type: 'addDiary', entry })
    }
    if (target === 'tour') startTour()
    else window.location.replace(href(TARGETS[target] ?? 'plan'))
    // Только при открытии ссылки.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <Screen title={t('app.title')} back="">
      <p>{t('demo.loading')}</p>
    </Screen>
  )
}
