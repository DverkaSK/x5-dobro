/**
 * Карта магазинов на Leaflet (BSD-2). Загружается отдельным файлом и только после
 * действия человека: подложка OpenStreetMap — единственный чужой сервер в приложении.
 */
import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { StoreRow } from '../data/stores'

interface Props {
  stores: StoreRow[]
  me: { lat: number; lon: number } | null
  selected: string | null
  onSelect: (id: string) => void
  onTileError: () => void
  label: string
}

const pin = (s: StoreRow, active: boolean) =>
  L.divIcon({
    className: '',
    html: `<span class="store-pin${s.blocked ? ' no' : ''}${active ? ' active' : ''}"></span>`,
    iconSize: active ? [40, 40] : [30, 30],
    iconAnchor: active ? [20, 20] : [15, 15],
  })

export default function StoreMap({ stores, me, selected, onSelect, onTileError, label }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!box.current) return
    const m = L.map(box.current, { zoomControl: false, attributionControl: true })
    L.control.zoom({ zoomInTitle: 'Приблизить', zoomOutTitle: 'Отдалить' }).addTo(m)
    m.attributionControl.setPrefix(false)
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© участники <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
    let errors = 0
    tiles.on('tileerror', () => {
      errors += 1
      if (errors === 3) onTileError()
    })
    tiles.addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Пины магазинов и «я здесь». Вид подстраивается под найденное.
  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.clearLayers()
    const points: L.LatLngExpression[] = []
    for (const s of stores) {
      const marker = L.marker([s.lat, s.lon], {
        icon: pin(s, s.id === selected),
        keyboard: false,
        zIndexOffset: s.id === selected ? 1000 : 0,
      })
      marker.on('click', () => onSelect(s.id))
      marker.addTo(g)
      points.push([s.lat, s.lon])
    }
    if (me) {
      L.marker([me.lat, me.lon], {
        icon: L.divIcon({
          className: '',
          html: '<span class="me-pin"></span>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
        keyboard: false,
        interactive: false,
      }).addTo(g)
      points.push([me.lat, me.lon])
    }
    if (points.length === 1) m.setView(points[0]!, 16)
    else if (points.length > 1)
      m.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 16 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stores, me])

  // Выбор из списка: пин крупнее, карта к нему.
  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.eachLayer((l) => {
      if (!(l instanceof L.Marker)) return
      const s = stores.find((x) => {
        const p = l.getLatLng()
        return x.lat === p.lat && x.lon === p.lng
      })
      if (s) {
        l.setIcon(pin(s, s.id === selected))
        l.setZIndexOffset(s.id === selected ? 1000 : 0)
      }
    })
    const s = stores.find((x) => x.id === selected)
    if (s)
      m.panTo([s.lat, s.lon], {
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
  }, [selected, stores])

  return (
    <div
      ref={box}
      className="leaflet-host"
      role="region"
      aria-label={label}
      style={{ height: '100%' }}
    />
  )
}
