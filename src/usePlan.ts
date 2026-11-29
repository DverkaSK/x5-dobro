import { useMemo } from 'react'
import { catalog } from './data'
import { budgetState } from './domain/budget'
import { buildLines, total } from './domain/plan'
import { splitTrips, walkOrder } from './domain/walk'
import type { Plan } from './domain/types'
import { useStore } from './state'

/** Всё, что выводится из плана: строки, итог, бюджет, походы в порядке прохода по магазину. */
export function derivePlan(plan: Plan, deptOrder?: string[] | null) {
  const lines = buildLines(plan, catalog)
  const sum = total(lines)
  const ready = plan.chain !== null && plan.budget !== null && plan.budget > 0
  const budget = budgetState(sum, plan.budget ?? 0)
  const tripCount = plan.chain === '5ka' ? plan.trips : 1
  const trips = splitTrips(lines, tripCount, catalog, plan.tripOf).map((t) =>
    walkOrder(t, catalog, deptOrder),
  )
  return { lines, total: sum, ready, budget, trips }
}

export function usePlan() {
  const { state } = useStore()
  const order = state.settings.deptOrder
  return useMemo(() => derivePlan(state.plan, order), [state.plan, order])
}
