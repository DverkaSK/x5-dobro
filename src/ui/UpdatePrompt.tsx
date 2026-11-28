import { useRegisterSW } from 'virtual:pwa-register/react'
import { t } from '../data'

/**
 * Офлайн-режим и обновления. Новая версия не перезагружает страницу сама —
 * чтобы не сбить человека посреди похода в магазин. Показываем ненавязчивую кнопку.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div className="callout info no-print" role="status" style={{ margin: '0.5rem 1rem' }}>
      <p>{t('update.text')}</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => void updateServiceWorker(true)}>
          {t('update.now')}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => setNeedRefresh(false)}>
          {t('update.later')}
        </button>
      </div>
    </div>
  )
}
