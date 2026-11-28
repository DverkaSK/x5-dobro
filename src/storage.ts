/**
 * Безопасная работа с localStorage. В приватном режиме, при запрете cookies или в превью
 * хранилище может быть недоступно — тогда приложение работает без сохранения, но не падает.
 */
const PREFIX = 'yasnaya-pokupka:'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* хранилище недоступно — продолжаем без сохранения */
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}
