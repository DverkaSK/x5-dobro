import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/golos-text/cyrillic-400.css'
import '@fontsource/golos-text/cyrillic-600.css'
import '@fontsource/golos-text/cyrillic-700.css'
import '@fontsource/golos-text/latin-400.css'
import '@fontsource/golos-text/latin-600.css'
import '@fontsource/golos-text/latin-700.css'
import './styles.css'
import App from './App'
import { initTelegram } from './telegram'

// Внутри Telegram — до первой отрисовки: адрес «#tgWebAppData=…» заменяется на нужный экран.
initTelegram()
import { StoreProvider } from './state'

// Только в разработке, по адресу с ?scan: React Scan подсвечивает лишние перерисовки.
if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('scan')) {
  const counts: Record<string, number> = {}
  ;(window as unknown as { __renders: typeof counts }).__renders = counts
  const { scan } = await import('react-scan')
  scan({
    enabled: true,
    onRender: (fiber) => {
      const type = fiber.type as { displayName?: string; name?: string } | null
      const name = type?.displayName ?? type?.name ?? 'anon'
      counts[name] = (counts[name] ?? 0) + 1
    },
  })
}

const root = document.getElementById('root')
if (!root) throw new Error('Нет элемента #root')

createRoot(root).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)
