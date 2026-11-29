import { useSyncExternalStore } from 'react'

/** Ширина, с которой у экрана есть вторая колонка (как в styles.css: 80rem). */
const QUERY = '(min-width: 80rem)'

function subscribe(cb: () => void) {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

/** true — экран широкий, вторая колонка рядом с содержимым. */
export function useWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
