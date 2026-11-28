import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { catalog } from './data'
import type { Equipment } from './data/schema'
import type { DiaryEntry } from './domain/diary'
import { emptyPlan, type ChainId, type Plan } from './domain/types'
import { buildLines } from './domain/plan'
import { load, save } from './storage'

export type FontSize = 'normal' | 'large' | 'xlarge'

export interface Settings {
  font: FontSize
  autoSpeak: boolean
  /** Упрощённый режим: без сумм в рублях, только «хватает / не хватает». */
  simpleMoney: boolean
  /** Оборудование, которого нет дома. */
  noEquipment: Equipment[]
}

export type Mark = 'taken' | 'skipped'

/** Ход похода в магазин. Сохраняется, чтобы перезагрузка не сбрасывала отметки. */
export interface Walk {
  marks: Record<string, Mark>
  index: number
  trip: number
  storeChecked: boolean
}

export interface State {
  settings: Settings
  plan: Plan
  walk: Walk
  diary: DiaryEntry[]
}

export const defaultSettings: Settings = {
  font: 'normal',
  autoSpeak: false,
  simpleMoney: false,
  noEquipment: [],
}
const emptyWalk = (): Walk => ({ marks: {}, index: 0, trip: 0, storeChecked: false })

export type Action =
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'toggleDish'; id: string }
  | { type: 'dishTimes'; id: string; times: number }
  | { type: 'toggleHave'; product: string }
  | { type: 'setChain'; chain: ChainId }
  | { type: 'setBudget'; budget: number | null }
  | { type: 'setRegion'; region: string }
  | { type: 'setQty'; product: string; qty: number }
  | { type: 'remove'; product: string }
  | { type: 'restore'; product: string }
  | { type: 'addExtra'; product: string; qty?: number }
  | { type: 'substitute'; from: string; to: string }
  | { type: 'setTrips'; trips: number }
  | { type: 'replacePlan'; plan: Plan }
  | { type: 'clearPlan' }
  | { type: 'mark'; product: string; mark: Mark | null }
  | { type: 'walkIndex'; index: number }
  | { type: 'walkTrip'; trip: number }
  | { type: 'storeChecked' }
  | { type: 'resetWalk' }
  | { type: 'demoTakeAll' }
  | { type: 'addDiary'; entry: DiaryEntry }
  | { type: 'removeDiary'; index: number }

const withoutKey = <T,>(obj: Record<string, T>, key: string) => {
  const copy = { ...obj }
  delete copy[key]
  return copy
}

export function reducer(state: State, action: Action): State {
  const plan = state.plan
  const setPlan = (p: Partial<Plan>, resetWalk = false): State => ({
    ...state,
    plan: { ...plan, ...p },
    walk: resetWalk ? emptyWalk() : state.walk,
  })
  switch (action.type) {
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
    case 'toggleDish':
      return setPlan({
        dishes: plan.dishes.some((d) => d.id === action.id)
          ? plan.dishes.filter((d) => d.id !== action.id)
          : [...plan.dishes, { id: action.id, times: 1 }],
      })
    case 'dishTimes':
      return setPlan({
        dishes:
          action.times <= 0
            ? plan.dishes.filter((d) => d.id !== action.id)
            : plan.dishes.some((d) => d.id === action.id)
              ? plan.dishes.map((d) => (d.id === action.id ? { ...d, times: action.times } : d))
              : [...plan.dishes, { id: action.id, times: action.times }],
      })
    case 'toggleHave':
      return setPlan({
        have: plan.have.includes(action.product)
          ? plan.have.filter((p) => p !== action.product)
          : [...plan.have, action.product],
      })
    case 'setChain':
      return setPlan({ chain: action.chain, trips: action.chain === 'perek' ? 1 : plan.trips })
    case 'setBudget':
      return setPlan({ budget: action.budget })
    case 'setRegion':
      return setPlan({ region: action.region })
    case 'setQty':
      return setPlan({
        qty: { ...plan.qty, [action.product]: Math.max(0, Math.round(action.qty)) },
      })
    case 'remove':
      return setPlan({
        removed: plan.removed.includes(action.product)
          ? plan.removed
          : [...plan.removed, action.product],
        extras: withoutKey(plan.extras, action.product),
      })
    case 'restore':
      return setPlan({ removed: plan.removed.filter((p) => p !== action.product) })
    case 'addExtra':
      return setPlan({
        extras: {
          ...plan.extras,
          [action.product]: (plan.extras[action.product] ?? 0) + (action.qty ?? 1),
        },
        removed: plan.removed.filter((p) => p !== action.product),
      })
    case 'substitute': {
      // Если меняем уже заменённый товар — меняем исходный.
      const original =
        Object.entries(plan.subs).find(([, to]) => to === action.from)?.[0] ?? action.from
      if (plan.extras[original] !== undefined) {
        const qty = plan.extras[original]
        return setPlan({ extras: { ...withoutKey(plan.extras, original), [action.to]: qty } })
      }
      return setPlan({ subs: { ...plan.subs, [original]: action.to } })
    }
    case 'setTrips':
      return setPlan({ trips: Math.min(4, Math.max(1, action.trips)) }, true)
    case 'replacePlan':
      return { ...state, plan: action.plan, walk: emptyWalk() }
    case 'clearPlan':
      return {
        ...state,
        plan: { ...emptyPlan(plan.region), chain: plan.chain, budget: plan.budget },
        walk: emptyWalk(),
      }
    case 'mark': {
      const marks = { ...state.walk.marks }
      if (action.mark) marks[action.product] = action.mark
      else delete marks[action.product]
      return { ...state, walk: { ...state.walk, marks } }
    }
    case 'walkIndex':
      return { ...state, walk: { ...state.walk, index: Math.max(0, action.index) } }
    case 'walkTrip':
      return { ...state, walk: { ...state.walk, trip: action.trip, index: 0 } }
    case 'storeChecked':
      return { ...state, walk: { ...state.walk, storeChecked: true } }
    case 'resetWalk':
      return { ...state, walk: emptyWalk() }
    case 'demoTakeAll': {
      const marks: Record<string, Mark> = {}
      for (const l of buildLines(plan, catalog)) marks[l.product] = 'taken'
      return { ...state, walk: { ...state.walk, marks, storeChecked: true } }
    }
    case 'addDiary':
      return { ...state, diary: [...state.diary, action.entry] }
    case 'removeDiary':
      return { ...state, diary: state.diary.filter((_, i) => i !== action.index) }
  }
}

export function initialState(): State {
  return {
    settings: { ...defaultSettings, ...load<Partial<Settings>>('settings', {}) },
    plan: { ...emptyPlan(catalog.pricesMeta.defaultRegion), ...load<Partial<Plan>>('plan', {}) },
    walk: { ...emptyWalk(), ...load<Partial<Walk>>('walk', {}) },
    diary: load<DiaryEntry[]>('diary', []),
  }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null)

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: State }) {
  const [state, dispatch] = useReducer(reducer, initial, (i) => i ?? initialState())
  useEffect(() => save('settings', state.settings), [state.settings])
  useEffect(() => save('plan', state.plan), [state.plan])
  useEffect(() => save('walk', state.walk), [state.walk])
  useEffect(() => save('diary', state.diary), [state.diary])
  useEffect(() => {
    document.documentElement.dataset.font = state.settings.font
  }, [state.settings.font])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore вне StoreProvider')
  return ctx
}
