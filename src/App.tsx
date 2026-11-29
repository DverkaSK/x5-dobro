import { lazy, Suspense, type ReactNode } from 'react'
import { useRoute, type Route } from './router'
import { Home } from './screens/Home'
import { Catalog } from './screens/Catalog'
import { Dish } from './screens/Dish'
import { Plan } from './screens/Plan'
import { StoreWalk } from './screens/StoreWalk'
import { Checkout } from './screens/Checkout'
import { NotFound } from './screens/NotFound'
import { Stores } from './screens/Stores'
import { UpdatePrompt } from './ui/UpdatePrompt'

const BreakProductRow = lazy(() =>
  import('./break/product-row/BreakPage').then((m) => ({ default: m.BreakPage })),
)
const StatesMoneyMeter = lazy(() =>
  import('./states/money-meter/StatesPage').then((m) => ({ default: m.StatesPage })),
)

// Экраны куратора, отчёта, печати и справки — отдельными файлами: основной путь грузится быстрее.
const FundPage = lazy(() => import('./screens/FundPage').then((m) => ({ default: m.FundPage })))
const Demo = lazy(() => import('./screens/Demo').then((m) => ({ default: m.Demo })))
const Print = lazy(() => import('./screens/Print').then((m) => ({ default: m.Print })))
const PlanImport = lazy(() =>
  import('./screens/PlanImport').then((m) => ({ default: m.PlanImport })),
)
const About = lazy(() => import('./screens/About').then((m) => ({ default: m.About })))
const Settings = lazy(() => import('./screens/Settings').then((m) => ({ default: m.Settings })))
const Diary = lazy(() => import('./screens/Diary').then((m) => ({ default: m.Diary })))
const Curator = lazy(() => import('./screens/Curator').then((m) => ({ default: m.Curator })))

const screens: Record<string, (route: Route) => ReactNode> = {
  '': () => <Home />,
  catalog: () => <Catalog />,
  dish: (r) => <Dish id={r.param ?? ''} />,
  plan: () => <Plan />,
  shop: () => <StoreWalk />,
  checkout: () => <Checkout />,
  curator: () => <Curator />,
  diary: () => <Diary />,
  settings: () => <Settings />,
  about: () => <About />,
  p: (r) => <PlanImport code={r.param ?? ''} />,
  print: () => <Print />,
  demo: (r) => <Demo target={r.param} />,
  fund: () => <FundPage />,
  stores: () => <Stores mode="pick" back="#/plan" />,
  // Временная страница состояний (state-machine), только в разработке. Удаляется вместе с src/states.
  ...(import.meta.env.DEV ? { states: () => <StatesMoneyMeter /> } : {}),
  // Временная страница break, только в разработке. Удаляется вместе с src/break.
  ...(import.meta.env.DEV ? { break: () => <BreakProductRow /> } : {}),
}

export default function App() {
  const route = useRoute()
  const render = screens[route.name]
  return (
    <div id="app">
      <UpdatePrompt />
      <Suspense fallback={<div className="screen" aria-busy="true" />}>
        {render ? render(route) : <NotFound />}
      </Suspense>
    </div>
  )
}
