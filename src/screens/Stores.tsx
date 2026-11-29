import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react'
import { parseHash } from '../router'
import { catalog, t } from '../data'
import {
  distanceM,
  loadStores,
  medianPoint,
  nearestStores,
  searchBlockedAddresses,
  searchStores,
  storeAddress,
  type StoreRow,
  type StoresData,
} from '../data/stores'
import { useStore, type ChosenStore } from '../state'
import { Screen } from '../ui/Screen'
import { Button } from 'react-aria-components'
import { Tip } from '../ui/Controls'
import { IconCheck, IconLocate, IconSearch, IconStore } from '../ui/Icons'

const StoreMap = lazy(() => import('../ui/StoreMap'))

type Me = { lat: number; lon: number }

const chainName = (id: string) => catalog.chains.chains.find((c) => c.id === id)?.name ?? ''

function distLabel(m: number): string {
  if (m < 1000) return t('stores.distM', { n: Math.max(10, Math.round(m / 10) * 10) })
  const km = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: m < 10_000 ? 1 : 0 })
  return t('stores.distKm', { n: km.format(m / 1000) })
}

function toChosen(s: StoreRow): ChosenStore {
  return {
    id: s.id,
    chain: s.chain,
    address: [s.city, storeAddress(s)].filter(Boolean).join(', '),
    lat: s.lat,
    lon: s.lon,
    blocked: s.blocked,
  }
}

function Status({ blocked }: { blocked: boolean }) {
  return (
    <span className={`status ${blocked ? 'no' : 'yes'}`}>
      {blocked ? t('stores.no') : t('stores.yes')}
    </span>
  )
}

/** Строка магазина. memo: при выборе перерисовываются только две строки — старая и новая. */
const StoreItem = memo(function StoreItem({
  store: s,
  selected,
  dist,
  onSelect,
}: {
  store: StoreRow
  selected: boolean
  dist: string | null
  onSelect: (id: string) => void
}) {
  return (
    <li>
      <button
        type="button"
        className="store-row"
        aria-pressed={selected}
        onClick={() => onSelect(s.id)}
      >
        <span>
          <strong>{chainName(s.chain)}</strong>
          <small>{[s.city, storeAddress(s)].filter(Boolean).join(', ') || '—'}</small>
          <Status blocked={s.blocked} />
        </span>
        {dist && <span className="dist">{dist}</span>}
      </button>
    </li>
  )
})

/**
 * Где купить: поиск по адресу или «рядом со мной», карта и список.
 * mode="shop" — шаг перед походом по магазину; mode="pick" — выбор заранее из списка.
 */
export function Stores({ mode, back }: { mode: 'shop' | 'pick'; back: string }) {
  const { state, dispatch } = useStore()
  const [data, setData] = useState<StoresData | null>(null)
  const [loadError, setLoadError] = useState(false)
  // Запрос живёт в адресе (#/stores?q=…): после перезагрузки и по ссылке список тот же.
  // Карту по такому адресу не включаем — подложка грузится только по действию человека.
  const [query, setQuery] = useState(() => parseHash(window.location.hash).query.get('q') ?? '')
  const [submitted, setSubmitted] = useState(query)
  const [me, setMe] = useState<Me | null>(null)
  const [geoState, setGeoState] = useState<'idle' | 'asking' | 'error'>('idle')
  const [mapOn, setMapOn] = useState(false)
  const [offline, setOffline] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [changing, setChanging] = useState(state.store === null)

  useEffect(() => {
    loadStores().then(setData, () => setLoadError(true))
  }, [])

  const results = useMemo(() => {
    if (!data) return []
    if (submitted) {
      const found = searchStores(data.stores, submitted, 5000)
      const center = me ?? medianPoint(found)
      return center ? nearestStores(found, center, 30) : []
    }
    if (me) return nearestStores(data.stores, me, 25)
    return []
  }, [data, submitted, me])

  const chosenRow = results.find((s) => s.id === selected) ?? null
  const blockedText =
    data && submitted ? searchBlockedAddresses(data.blockedElsewhere, submitted) : []
  const searched = submitted !== '' || me !== null

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeoState('error')
      return
    }
    setGeoState('asking')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lon: p.coords.longitude })
        setGeoState('idle')
        setSubmitted('')
        setMapOn(true)
      },
      () => setGeoState('error'),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 300_000 },
    )
  }

  const finish = (s: ChosenStore | null) => {
    if (s) dispatch({ type: 'setStore', store: s })
    if (mode === 'shop') dispatch({ type: 'storeChecked' })
    else window.location.hash = back
  }

  const title = t('stores.title')
  const current = state.store

  // Магазин уже выбран — показываем его и даём подтвердить одним нажатием.
  if (current && !changing) {
    return (
      <Screen
        title={title}
        back={back}
        tabs={mode === 'pick'}
        action={
          <button
            type="button"
            className="btn btn-primary btn-big"
            disabled={current.blocked}
            onClick={() => finish(null)}
          >
            <IconCheck />
            {t('stores.go')}
          </button>
        }
      >
        <section className={`store-chosen${current.blocked ? ' no' : ''}`} aria-live="polite">
          <p className="note">{t('stores.chosen')}</p>
          <h2>{chainName(current.chain)}</h2>
          <p>{current.address}</p>
          <Status blocked={current.blocked} />
          {current.blocked && <p className="hint">{t('stores.blockedHint')}</p>}
        </section>
        <button
          type="button"
          className="btn btn-secondary btn-big"
          onClick={() => setChanging(true)}
        >
          <IconStore />
          {t('stores.change')}
        </button>
        {mode === 'shop' && (
          <button type="button" className="btn btn-quiet btn-wide" onClick={() => finish(null)}>
            {t('stores.inStore')}
          </button>
        )}
      </Screen>
    )
  }

  return (
    <Screen
      title={title}
      back={back}
      tabs={mode === 'pick'}
      action={
        chosenRow ? (
          <button
            type="button"
            className="btn btn-primary btn-big"
            disabled={chosenRow.blocked}
            onClick={() => finish(toChosen(chosenRow))}
          >
            {!chosenRow.blocked && <IconCheck />}
            {chosenRow.blocked ? t('stores.no') : t('stores.go')}
          </button>
        ) : mode === 'shop' ? (
          <button type="button" className="btn btn-secondary btn-big" onClick={() => finish(null)}>
            {t('stores.inStore')}
          </button>
        ) : undefined
      }
    >
      <div className="stores-layout">
        <div className="stores-top">
          <p className="lead">{t('stores.lead')}</p>

          <form
            className="store-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              setSubmitted(query.trim())
              const url = new URL(window.location.href)
              const path = window.location.hash.split('?')[0] || '#/stores'
              url.hash = query.trim() ? `${path}?q=${encodeURIComponent(query.trim())}` : path
              window.history.replaceState(null, '', url)
              setSelected(null)
              if (query.trim()) setMapOn(true)
            }}
          >
            <label className="visually-hidden" htmlFor="store-q">
              {t('stores.search')}
            </label>
            <input
              id="store-q"
              type="search"
              enterKeyHint="search"
              spellCheck={false}
              name="store-search"
              autoComplete="off"
              placeholder={t('stores.searchExample')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Tip text={t('stores.searchBtn')}>
              <Button
                type="submit"
                className="btn btn-secondary btn-icon"
                aria-label={t('stores.searchBtn')}
              >
                <IconSearch />
              </Button>
            </Tip>
          </form>
        </div>
        <div className="stores-map">
          <div className="map-box">
            {mapOn && !offline ? (
              <Suspense fallback={<div className="map-idle" />}>
                <StoreMap
                  stores={results}
                  me={me}
                  selected={selected}
                  onSelect={setSelected}
                  onTileError={() => setOffline(true)}
                  label={title}
                />
              </Suspense>
            ) : (
              <div className="map-idle">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={locate}
                  disabled={geoState === 'asking'}
                >
                  <IconLocate />
                  {geoState === 'asking' ? t('stores.locating') : t('stores.near')}
                </button>
                <p>{offline ? t('stores.offline') : t('stores.mapHint')}</p>
              </div>
            )}
          </div>
        </div>
        <div className="stores-rest">
          {mapOn && (
            <button
              type="button"
              className="btn btn-quiet btn-wide"
              onClick={locate}
              disabled={geoState === 'asking'}
            >
              <IconLocate />
              {geoState === 'asking' ? t('stores.locating') : t('stores.near')}
            </button>
          )}

          <div aria-live="polite">
            {loadError && <p className="callout">{t('stores.offline')}</p>}
            {!data && !loadError && searched && <p className="hint">{t('stores.loading')}</p>}
            {geoState === 'error' && <p className="callout">{t('stores.noGeo')}</p>}
            {data && searched && results.length === 0 && (
              <p className="callout">{t('stores.none')}</p>
            )}
            {results.length > 0 && (
              <p className="result-count">{t('stores.found', { n: results.length })}</p>
            )}
            {chosenRow?.blocked && <p className="callout danger">{t('stores.blockedHint')}</p>}
            {blockedText.length > 0 && (
              <div className="callout danger">
                <p className="callout-title">{t('stores.listedTitle')}</p>
                <ul>
                  {blockedText.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {results.length > 0 && (
            <ul className="store-list">
              {results.map((s) => (
                <StoreItem
                  key={s.id}
                  store={s}
                  selected={selected === s.id}
                  dist={me ? distLabel(distanceM(me, s)) : null}
                  onSelect={setSelected}
                />
              ))}
            </ul>
          )}

          {data && (
            <p className="osm-note">
              {t('stores.osm', {
                date: new Intl.DateTimeFormat('ru-RU').format(new Date(`${data.checked}T12:00:00`)),
              })}
            </p>
          )}
        </div>
      </div>
    </Screen>
  )
}
