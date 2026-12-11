import { Activity, ShieldAlert, Syringe, Thermometer, X } from 'lucide-react'
import { useState } from 'react'
import { isPending, useWorkspace, type Workspace } from '../../api/useWorkspace'
import { hasFever, Loading, RISK_LABEL, SEVERITY_LABEL, SEVERITY_TONE, STATUS_LABEL, Switcher, temp } from '../../components/shared'
import { AerialMap, type View } from './AerialMap'
import './style.css'

export default function Page() {
  const data = useWorkspace()
  return (
    <>
      <Switcher data={data} />
      {data ? <Hud data={data} /> : <Loading />}
    </>
  )
}

function Hud({ data }: { data: Workspace }) {
  const [view, setView] = useState<View>('zones')
  const [selected, setSelected] = useState<string | null>(null)
  const pending = data.cases.filter(isPending)
  const zone = view === 'zones' ? data.taluks.find((t) => t.name === selected) : undefined
  const district = view === 'state' ? data.districts.find((d) => d.district === selected) : undefined
  const zoneHerd = data.herd.filter((a) => a.taluk === zone?.name)
  const quarantined = data.taluks.filter((t) => t.risk !== 'green')
  const fever = data.herd.filter((a) => hasFever(a.tempF))
  const cover = Math.round(data.taluks.reduce((s, t) => s + t.vaccinatedPct, 0) / data.taluks.length)

  const tiles = [
    { label: 'Open cases', value: String(pending.length), note: `${pending.filter((c) => SEVERITY_TONE[c.severity] === 'red').length} urgent`, Icon: Activity },
    { label: 'Quarantine zones', value: String(quarantined.length), note: `${quarantined.reduce((s, t) => s + t.active, 0)} cases inside`, Icon: ShieldAlert },
    { label: 'Fever alerts', value: String(fever.length), note: `peak ${temp(Math.max(...data.herd.map((a) => a.tempF)))}`, Icon: Thermometer },
    { label: 'Vaccine cover', value: `${cover}%`, note: 'taluk average', Icon: Syringe },
  ]

  return (
    <main className="h-stage">
      <AerialMap view={view} taluks={data.taluks} districts={data.districts} selected={selected} onSelect={setSelected} />

      <aside className="h-left glass">
        <h1>{view === 'zones' ? 'Mysuru containment' : 'Karnataka watch'}</h1>
        <div className="h-toggle" role="group" aria-label="Map scale">
          <button aria-pressed={view === 'zones'} onClick={() => { setView('zones'); setSelected(null) }}>Village zones</button>
          <button aria-pressed={view === 'state'} onClick={() => { setView('state'); setSelected(null) }}>Districts</button>
        </div>
        <ul>
          {(view === 'zones'
            ? data.taluks.map((t) => ({ key: t.name, sub: `${t.village} · ${t.suspect}`, risk: t.risk, count: t.active }))
            : data.districts.map((d) => ({ key: d.district, sub: RISK_LABEL[d.risk], risk: d.risk, count: d.cases }))
          ).map((row) => (
            <li key={row.key}>
              <button className="h-row" aria-pressed={selected === row.key} onClick={() => setSelected(row.key)}>
                <i className={`h-dot h-dot-${row.risk}`} aria-hidden />
                <span><b>{row.key}</b><small>{row.sub}</small></span>
                <span className="mono h-num">{row.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <aside className="h-right glass">
        {zone || district ? (
          <div className="h-focus">
            <div className="h-focus-head">
              <h2>{zone ? zone.village : district!.district}</h2>
              <button onClick={() => setSelected(null)} aria-label="Close zone detail"><X size={18} /></button>
            </div>
            <span className={`pill tone-${zone?.risk ?? district!.risk}`}>{RISK_LABEL[zone?.risk ?? district!.risk]}</span>
            <dl>
              {zone ? (
                <>
                  <div><dt>Suspected</dt><dd>{zone.suspect}</dd></div>
                  <div><dt>Active / total</dt><dd className="mono">{zone.active} / {zone.total}</dd></div>
                  <div><dt>Zone radius</dt><dd className="mono">{zone.radiusKm} km</dd></div>
                  <div><dt>Vaccinated</dt><dd className="mono">{zone.vaccinatedPct}%</dd></div>
                  <div><dt>Centre</dt><dd className="mono">{zone.lat.toFixed(3)}, {zone.lng.toFixed(3)}</dd></div>
                </>
              ) : (
                <>
                  <div><dt>Reports</dt><dd className="mono">{district!.cases}</dd></div>
                  <div><dt>Centre</dt><dd className="mono">{district!.lat.toFixed(3)}, {district!.lng.toFixed(3)}</dd></div>
                </>
              )}
            </dl>
            {zoneHerd.map((a) => (
              <p key={a.tag} className="h-animal"><span className="mono">{a.tag}</span><span className={`mono ${hasFever(a.tempF) ? 'h-hot' : ''}`}>{temp(a.tempF)}</span></p>
            ))}
          </div>
        ) : (
          <>
            <h2>Triage feed</h2>
            {pending.length === 0 ? <p>No cases are waiting.</p> : (
              <ul>
                {pending.map((c) => (
                  <li key={c.id} className="h-case">
                    <span className="h-case-top">
                      <span className={`pill tone-${SEVERITY_TONE[c.severity]}`}>{SEVERITY_LABEL[c.severity]}</span>
                      <span className="mono">{c.tag ?? `#${c.id}`}</span>
                    </span>
                    <b>{c.title}</b>
                    <small>{[c.village, STATUS_LABEL[c.status], c.tempF && temp(c.tempF)].filter(Boolean).join(' · ')}</small>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </aside>

      <dl className="h-dock glass">
        {tiles.map(({ label, value, note, Icon }) => (
          <div key={label}>
            <dt><span><Icon size={18} aria-hidden /></span>{label}</dt>
            <dd>{value}<small>{note}</small></dd>
          </div>
        ))}
      </dl>
    </main>
  )
}
