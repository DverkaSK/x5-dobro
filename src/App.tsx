import type { ReactNode } from 'react'
import { useRoute, type Route } from './router'
import { Home } from './screens/Home'
import { Catalog } from './screens/Catalog'
import { Dish } from './screens/Dish'
import { Plan } from './screens/Plan'
import { StoreWalk } from './screens/StoreWalk'
import { Checkout } from './screens/Checkout'
import { Curator } from './screens/Curator'
import { Diary } from './screens/Diary'
import { Settings } from './screens/Settings'
import { About } from './screens/About'
import { NotFound } from './screens/NotFound'
import { PlanImport } from './screens/PlanImport'
import { Print } from './screens/Print'
import { Demo } from './screens/Demo'
import { FundPage } from './screens/FundPage'
import { UpdatePrompt } from './ui/UpdatePrompt'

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
}

export default function App() {
  const route = useRoute()
  const render = screens[route.name]
  return (
    <main id="main">
      <UpdatePrompt />
      {render ? render(route) : <NotFound />}
    </main>
  )
}
