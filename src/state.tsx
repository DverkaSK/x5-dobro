import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { catalog } from './data'
import type { Equipment } from './data/schema'
import type { DiaryEntry } from './domain/diary'
import { emptyPlan, type ChainId, type Plan } from './domain/types'
import { buildLines } from './domain/plan'
import { load, save } from './storage'
import { onTelegramTheme, syncTelegramColors, telegramScheme } from './telegram'

export type FontSize = 'normal' | 'large' | 'xlarge'
/** Тема: как в телефоне, светлая или тёмная. */
export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  font: FontSize
  theme: Theme
  autoSpeak: boolean
  /** Упрощённый режим: без сумм в рублях, только «хватает / не хватает». */
  simpleMoney: boolean
  /** Оборудование, которого нет дома. */
  noEquipment: Equipment[]
  /** Порядок отделов в своём магазине. null — обычный порядок. */
  deptOrder: string[] | null
}

export type Mark = 'taken' | 'skipped'

/** Ход похода в магазин. Сохраняется, чтобы перезагрузка не сбрасывала отметки. */
export interface Walk {
  marks: Record<string, Mark>
  index: number
  trip: number
  storeChecked: boolean
}

/** Магазин, выбранный на карте. Хранится только в этом телефоне. */
export interface ChosenStore {
  id: string
  chain: ChainId
  address: string
  lat: number
  lon: number
  /** Магазин есть в списке X5, где сертификат временно не принимают. */
  blocked: boolean
}

export interface State {
  settings: Settings
  plan: Plan
  walk: Walk
  diary: DiaryEntry[]
  store: ChosenStore | null
  /** Последнее «Убрать»: план до него — для кнопки «Вернуть». Не сохраняется. */
  lastRemoved?: { product: string; plan: Plan } | null
}

export const defaultSettings: Settings = {
  font: 'normal',
  theme: 'system',
  autoSpeak: false,
  simpleMoney: false,
  noEquipment: [],
  deptOrder: null,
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
  | { type: 'undoRemove' }
  | { type: 'dismissUndo' }
  | { type: 'restore'; product: string }
  | { type: 'addExtra'; product: string; qty?: number }
  | { type: 'substitute'; from: string; to: string }
  | { type: 'setTrips'; trips: number }
  /** Переложить товар в поход (номер с нуля). */
  | { type: 'moveToTrip'; product: string; trip: number }
  | { type: 'replacePlan'; plan: Plan }
  | { type: 'clearPlan' }
  | { type: 'mark'; product: string; mark: Mark | null }
  | { type: 'walkIndex'; index: number }
  | { type: 'walkTrip'; trip: number }
  | { type: 'storeChecked' }
  | { type: 'setStore'; store: ChosenStore | null }
  | { type: 'resetWalk' }
  | { type: 'demoTakeAll' }
  | { type: 'addDiary'; entry: DiaryEntry }
  | { type: 'removeDiary'; index: number }
  | { type: 'insertDiary'; index: number; entry: DiaryEntry }

const withoutKey = <T,>(obj: Record<string, T>, key: string) => {
  const copy = { ...obj }
  delete copy[key]
  return copy
}

/** Продукты блюда. */
const dishProducts = (id: string): string[] =>
  catalog.dishById.get(id)?.items.map((i) => i.product) ?? []

/** Блюдо выбрали заново — значит, его продукты нужны: снимаем с них «убрано». */
const unremoveDish = (plan: Plan, id: string): string[] => {
  const own = dishProducts(id)
  return plan.removed.filter((p) => !own.includes(p))
}

/**
 * Убрали продукт. Если у блюда не осталось ни одного продукта в списке (всё убрано или есть дома,
 * и хотя бы что-то убрано), блюдо больше не выбрано: иначе на его странице «Перейти к списку», а список пуст.
 */
function removeProduct(plan: Plan, product: string): Partial<Plan> {
  const removed = plan.removed.includes(product) ? plan.removed : [...plan.removed, product]
  const gone = (p: string) => removed.includes(p) || plan.have.includes(p)
  const dishes = plan.dishes.filter((d) => {
    const items = dishProducts(d.id)
    return !(items.includes(product) && items.every(gone))
  })
  if (dishes.length === plan.dishes.length)
    return { removed, extras: withoutKey(plan.extras, product) }
  // Ушедшие блюда больше не держат свои продукты в «убранных»: остаются только продукты оставшихся блюд.
  const stillNeeded = new Set(dishes.flatMap((d) => dishProducts(d.id)))
  return {
    dishes,
    removed: removed.filter((p) => stillNeeded.has(p)),
    extras: withoutKey(plan.extras, product),
  }
}

export function reducer(state: State, action: Action): State {
  const next = planReducer(state, action)
  if (action.type === 'remove' || next === state) return next
  // Список поменяли другим действием — «Вернуть» откатил бы и его, поэтому отмена больше не предлагается.
  return next.plan !== state.plan && next.lastRemoved ? { ...next, lastRemoved: null } : next
}

function planReducer(state: State, action: Action): State {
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
      return plan.dishes.some((d) => d.id === action.id)
        ? setPlan({ dishes: plan.dishes.filter((d) => d.id !== action.id) })
        : setPlan({
            dishes: [...plan.dishes, { id: action.id, times: 1 }],
            removed: unremoveDish(plan, action.id),
          })
    case 'dishTimes':
      return setPlan({
        ...(plan.dishes.some((d) => d.id === action.id) || action.times <= 0
          ? {}
          : { removed: unremoveDish(plan, action.id) }),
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
      return {
        ...setPlan(removeProduct(plan, action.product)),
        lastRemoved: { product: action.product, plan },
      }
    case 'dismissUndo':
      return state.lastRemoved ? { ...state, lastRemoved: null } : state
    case 'undoRemove':
      return state.lastRemoved
        ? { ...state, plan: state.lastRemoved.plan, lastRemoved: null }
        : state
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
    case 'moveToTrip':
      return setPlan(
        { tripOf: { ...(state.plan.tripOf ?? {}), [action.product]: Math.max(0, action.trip) } },
        true,
      )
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
    case 'setStore':
      return { ...state, store: action.store }
    case 'resetWalk':
      return { ...state, walk: emptyWalk() }
    case 'demoTakeAll': {
      const marks: Record<string, Mark> = {}
      for (const l of buildLines(plan, catalog)) marks[l.product] = 'taken'
      return { ...state, walk: { ...state.walk, marks, storeChecked: true } }
    }
    case 'insertDiary': {
      const diary = [...state.diary]
      diary.splice(Math.min(action.index, diary.length), 0, action.entry)
      return { ...state, diary }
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
    store: load<ChosenStore | null>('store', null),
  }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null)
/** Только dispatch: он не меняется, поэтому подписанные на него строки не перерисовываются. */
const DispatchCtx = createContext<((a: Action) => void) | null>(null)

export function StoreProvider({
  children,
  initial,
  persist = true,
}: {
  children: ReactNode
  initial?: State
  /** false — ничего не сохранять (временные страницы состояний в разработке). */
  persist?: boolean
}) {
  const [state, dispatch] = useReducer(reducer, initial, (i) => i ?? initialState())
  useEffect(() => void (persist && save('settings', state.settings)), [persist, state.settings])
  useEffect(() => void (persist && save('plan', state.plan)), [persist, state.plan])
  useEffect(() => void (persist && save('walk', state.walk)), [persist, state.walk])
  useEffect(() => void (persist && save('store', state.store)), [persist, state.store])
  useEffect(() => void (persist && save('diary', state.diary)), [persist, state.diary])
  useEffect(() => {
    document.documentElement.dataset.font = state.settings.font
  }, [state.settings.font])
  useEffect(() => applyTheme(state.settings.theme), [state.settings.theme])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return (
    <DispatchCtx.Provider value={dispatch}>
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </DispatchCtx.Provider>
  )
}

export function useDispatch() {
  const d = useContext(DispatchCtx)
  if (!d) throw new Error('useDispatch вне StoreProvider')
  return d
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore вне StoreProvider')
  return ctx
}

/** Ставит data-theme на <html>. «Как в телефоне» — следит за системной темой (вечером телефон сам переключается). */
function applyTheme(theme: Theme): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const html = document.documentElement
  const set = () => {
    // «Как в телефоне»: внутри Telegram — тема Telegram, иначе — системная.
    const system = telegramScheme() ?? (media.matches ? 'dark' : 'light')
    const next = theme === 'system' ? system : theme
    if (html.dataset.theme === next) return syncTelegramColors()
    // Без этого все переходы цвета запустятся разом и экран «смажется».
    html.classList.add('theme-switching')
    html.dataset.theme = next
    void html.offsetHeight
    requestAnimationFrame(() =>
      requestAnimationFrame(() => html.classList.remove('theme-switching')),
    )
    syncTelegramColors()
  }
  set()
  if (theme !== 'system') return () => {}
  media.addEventListener('change', set)
  const offTg = onTelegramTheme(set)
  return () => {
    media.removeEventListener('change', set)
    offTg()
  }
}
