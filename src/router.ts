import { useEffect, useState } from 'react'

/** Маршрут из hash: `#/dish/grechka` → { name: 'dish', param: 'grechka' } */
export interface Route {
  name: string
  param?: string
  query: URLSearchParams
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '')
  const [path = '', qs = ''] = raw.split('?')
  const [name = '', ...rest] = path.split('/').filter(Boolean)
  const param = rest.length ? decodeURIComponent(rest.join('/')) : undefined
  return { name, param, query: new URLSearchParams(qs) }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function href(name: string, param?: string): string {
  if (!name) return '#/'
  return param ? `#/${name}/${encodeURIComponent(param)}` : `#/${name}`
}

export function go(name: string, param?: string): void {
  window.location.hash = href(name, param)
}
