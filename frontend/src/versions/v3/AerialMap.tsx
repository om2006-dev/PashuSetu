import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { Taluk } from '../../api/livestock'
import type { HeatmapPoint } from '../../api/types'

export type View = 'zones' | 'state'

/** Uneven ring around a village, so a quarantine line reads like a surveyed boundary. */
function ring({ lat, lng, radiusKm }: Taluk): [number, number][] {
  const wobble = [1, 0.82, 1.12, 0.9, 1.08, 0.78, 1.15, 0.92, 1.02]
  return wobble.map((w, i) => {
    const angle = (i / wobble.length) * 2 * Math.PI
    const dLat = (radiusKm * w) / 111
    return [lat + dLat * Math.sin(angle), lng + (dLat / Math.cos((lat * Math.PI) / 180)) * Math.cos(angle)]
  })
}

const pin = (tone: string, name: string, count: number) =>
  L.divIcon({
    className: 'h-pin-wrap',
    iconSize: [0, 0],
    // Names come from the backend, so they are escaped before going into markup.
    html: `<span class="h-pin h-pin-${tone}"><span class="h-pin-body"><b>${count}</b>${name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}</span><i class="h-pin-stem"></i><i class="h-pin-halo"></i></span>`,
  })

export function AerialMap({ view, taluks, districts, selected, onSelect }: {
  view: View
  taluks: Taluk[]
  districts: HeatmapPoint[]
  selected: string | null
  onSelect: (name: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const select = useRef(onSelect)
  select.current = onSelect
  const [centre, setCentre] = useState('')

  useEffect(() => {
    if (!host.current) return
    const instance = L.map(host.current, { zoomControl: false, zoomSnap: 0.25 })
    map.current = instance
    L.control.zoom({ position: 'topright' }).addTo(instance)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
      maxZoom: 17,
    }).addTo(instance)
    instance.on('move', () => {
      const c = instance.getCenter()
      setCentre(`${c.lat.toFixed(4)}° N  ${c.lng.toFixed(4)}° E  Z${instance.getZoom().toFixed(1)}`)
    })
    return () => {
      instance.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    const instance = map.current
    if (!instance) return
    const layer = L.layerGroup().addTo(instance)
    const marks = view === 'zones'
      ? taluks.map((t) => ({ key: t.name, name: t.village, lat: t.lat, lng: t.lng, risk: t.risk, count: t.active }))
      : districts.map((d) => ({ key: d.district, name: d.district, lat: d.lat, lng: d.lng, risk: d.risk, count: d.cases }))

    if (view === 'zones') {
      for (const t of taluks.filter((t) => t.risk !== 'green')) {
        // Outer surveillance line, then the filled quarantine zone inside it.
        L.polygon(ring({ ...t, radiusKm: t.radiusKm * 2 }), { className: 'h-zone h-watch', interactive: false }).addTo(layer)
        L.polygon(ring(t), { className: `h-zone h-zone-${t.risk}`, interactive: false }).addTo(layer)
      }
    }
    for (const m of marks) {
      const label = `${m.name}: ${m.count} cases`
      L.marker([m.lat, m.lng], { icon: pin(m.risk, m.name, m.count), title: label, alt: label, zIndexOffset: m.risk === 'red' ? 500 : 0 })
        .on('click', () => select.current(m.key))
        .addTo(layer)
    }
    const wide = window.innerWidth > 1100 // same breakpoint as style.css
    if (marks.length) {
      instance.fitBounds(L.latLngBounds(marks.map((m) => [m.lat, m.lng])), {
        paddingTopLeft: wide ? [440, 110] : [50, 70],
        paddingBottomRight: wide ? [440, 190] : [50, 30],
      })
    }
    return () => void layer.remove()
  }, [view, taluks, districts])

  useEffect(() => {
    const target = view === 'zones' ? taluks.find((t) => t.name === selected) : districts.find((d) => d.district === selected)
    if (target && map.current) map.current.flyTo([target.lat, target.lng], view === 'zones' ? 12 : 9, { duration: 0.9 })
  }, [selected, view, taluks, districts])

  return (
    <>
      <div ref={host} className="h-map" role="region" aria-label="Aerial map of outbreak zones" />
      <p className="h-coords glass mono" aria-live="off">{centre}</p>
    </>
  )
}
