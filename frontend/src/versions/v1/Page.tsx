import { Bell, CloudSun, Download, HeartPulse, LayoutGrid, LineChart, MapPin, Search, ShieldCheck, Syringe, Table2, Tag } from 'lucide-react'
import { useState } from 'react'
import { weather, type CaseRow } from '../../api/livestock'
import { isPending, useWorkspace, type Workspace } from '../../api/useWorkspace'
import { AllClear, AnimalPhoto, HEALTH_LABEL, HEALTH_TONE, hasFever, Loading, RISK_LABEL, SEVERITY_LABEL, SEVERITY_TONE, STATUS_LABEL, Switcher, temp, today, when } from '../../components/shared'
import { Gauge, Spark, TrendChart } from './charts'
import './style.css'

const NAV = [
  { id: 'overview', label: 'Dashboard', Icon: LayoutGrid },
  { id: 'trend', label: 'Outbreak trend', Icon: LineChart },
  { id: 'triage', label: 'Triage queue', Icon: Table2 },
  { id: 'taluks', label: 'Taluk zones', Icon: MapPin },
  { id: 'herd', label: 'Herd vitals', Icon: Tag },
]

export default function Page() {
  const data = useWorkspace()
  return (
    <>
      <Switcher data={data} />
      {data ? <Dashboard data={data} /> : <Loading />}
    </>
  )
}

function exportCsv(rows: CaseRow[]) {
  // Quote every cell and defuse spreadsheet formulas in farmer-entered text.
  const cell = (value: unknown) => `"${String(value ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`
  const lines = [['Case', 'Ear tag', 'Title', 'Symptoms', 'Severity', 'Status', 'Taluk'], ...rows.map((c) => [c.id, c.tag, c.title, c.symptoms, c.severity, STATUS_LABEL[c.status], c.taluk])]
  const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: 'triage-queue.csv' }).click()
  URL.revokeObjectURL(url)
}

function Dashboard({ data }: { data: Workspace }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'open' | 'urgent' | 'closed'>('open')
  const [selected, setSelected] = useState<number | null>(null)
  const [section, setSection] = useState('overview')

  const q = query.trim().toLowerCase()
  const rows = data.cases.filter(
    (c) =>
      (filter === 'closed' ? !isPending(c) : isPending(c) && (filter === 'open' || SEVERITY_TONE[c.severity] === 'red')) &&
      (!q || `${c.id} ${c.tag} ${c.title} ${c.symptoms} ${c.taluk} ${c.village}`.toLowerCase().includes(q)),
  )
  const current = rows.find((c) => c.id === selected)
  const pending = data.cases.filter(isPending)
  const columns = { tag: rows.some((c) => c.tag), temp: rows.some((c) => c.tempF), place: rows.some((c) => c.taluk) }

  const count = (health: string) => data.herd.filter((a) => HEALTH_TONE[a.health] === health).length
  const healthy = count('green')
  const vaccinated = Math.round(data.taluks.reduce((s, t) => s + t.vaccinatedPct, 0) / data.taluks.length)
  const zone = data.taluks[0]
  const attention = data.herd[0]
  const go = (id: string) => {
    setSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="a-shell">
      <aside className="a-side">
        <div className="a-logo"><span><ShieldCheck size={22} aria-hidden /></span>KBN Ag-Ops</div>
        <label className="a-search">
          <Search size={18} aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go('triage')} placeholder="Find tag, taluk, symptom" aria-label="Search cases" />
        </label>
        <nav aria-label="Sections">
          {NAV.map(({ id, label, Icon }) => (
            <button key={id} aria-current={section === id ? 'true' : undefined} onClick={() => go(id)}>
              <Icon size={19} aria-hidden />{label}
            </button>
          ))}
        </nav>
        <div className="a-side-foot"><Syringe size={18} aria-hidden />FMD drive: round 6 open</div>
      </aside>

      <main className="a-main">
        <header className="a-head" id="overview">
          <div>
            <h1>{data.district} outbreak command</h1>
            <p className="muted">Namaskara, {data.userName}. {pending.length} cases are open.</p>
          </div>
          <div className="row">
            <button className="btn" onClick={() => go('triage')}><Bell size={18} aria-hidden /><span className="mono">{pending.filter((c) => SEVERITY_TONE[c.severity] === 'red').length}</span> urgent</button>
            <button className="btn btn-primary" onClick={() => exportCsv(rows)}><Download size={18} aria-hidden />Export queue</button>
          </div>
        </header>

        <div className="a-top">
          <section className="a-card a-station">
            <span className="a-chip"><MapPin size={16} aria-hidden />{weather.place}</span>
            <div className="a-station-body">
              <div>
                <h2>{today({ weekday: 'long' })}</h2>
                <p className="muted">{today({ day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <CloudSun size={64} className="a-sun" aria-hidden />
            </div>
            <div className="a-station-body">
              <p className="a-big">{weather.tempC}°C<span className="small muted">Humidity {weather.humidity}%</span></p>
              <p className="a-sky">{weather.sky}<span className="small muted">Tick activity: raised</span></p>
            </div>
          </section>

          <section className="a-card">
            <h2>Herd health</h2>
            <Gauge
              value={`${Math.round((healthy / data.herd.length) * 100)}%`}
              label={`${healthy} of ${data.herd.length} tracked animals healthy`}
              parts={[{ tone: 'green', count: healthy }, { tone: 'yellow', count: count('yellow') }, { tone: 'red', count: count('red') }]}
            />
            <ul className="a-legend">
              <li><i className="a-dot a-dot-green" />Healthy {healthy}</li>
              <li><i className="a-dot a-dot-yellow" />Watch {count('yellow')}</li>
              <li><i className="a-dot a-dot-red" />Critical {count('red')}</li>
            </ul>
          </section>

          <div className="a-kpis">
            <section className="a-card a-kpi">
              <h3>Open cases</h3>
              <span className="a-kpi-icon"><HeartPulse size={22} aria-hidden /></span>
              <p>{pending.length}</p>
              <small><b className="a-up">{pending.filter((c) => c.status === 'pending').length}</b> awaiting a vet</small>
            </section>
            <section className="a-card a-kpi">
              <h3>Vaccination cover</h3>
              <span className="a-kpi-icon"><Syringe size={22} aria-hidden /></span>
              <p>{vaccinated}%</p>
              <small><b>{zone.name}</b> lowest at {zone.vaccinatedPct}%</small>
            </section>
          </div>
        </div>

        <div className="a-mid">
          <section className="a-card" id="trend">
            <div className="a-card-head">
              <h2>Outbreak trend</h2>
              <span className="a-chip">New reports, 12 weeks</span>
            </div>
            <TrendChart values={data.trend} />
          </section>

          <section className="a-scene">
            <img src="/images/farm-ploughing.jpg" alt="Farmers ploughing a field with a pair of bullocks" />
            <div className="a-scene-panel">
              <div className="a-card-head">
                <h3>{zone.village}, {zone.name}</h3>
                <span className="pill tone-red">{RISK_LABEL[zone.risk]}</span>
              </div>
              <dl>
                <div><dt>Active</dt><dd className="mono">{zone.active}</dd></div>
                <div><dt>Zone radius</dt><dd className="mono">{zone.radiusKm} km</dd></div>
                <div><dt>Top animal</dt><dd className="mono">{attention.tag}</dd></div>
              </dl>
            </div>
          </section>
        </div>

        <div className="a-bottom">
          <section className="a-card" id="triage">
            <div className="a-card-head">
              <h2>Triage queue</h2>
              <div className="a-seg" role="group" aria-label="Filter cases">
                {(['open', 'urgent', 'closed'] as const).map((f) => (
                  <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
                ))}
              </div>
            </div>
            {rows.length === 0 ? (
              pending.length === 0 ? <AllClear text="No cases are waiting." /> : <p className="muted a-empty">No case matches this view.</p>
            ) : (
              <div className="a-table-wrap">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Case</th>{columns.tag && <th>Ear tag</th>}<th>Symptoms</th>{columns.temp && <th>Temp</th>}{columns.place && <th>Taluk</th>}<th>Severity</th><th>Vet triage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c) => (
                      <tr key={c.id} aria-selected={selected === c.id}>
                        <td><button className="a-link mono" aria-expanded={selected === c.id} onClick={() => setSelected(selected === c.id ? null : c.id)}>#{c.id}</button></td>
                        {columns.tag && <td><span className="mono">{c.tag ?? '—'}</span><small>{c.breed}</small></td>}
                        <td>{c.symptoms || c.title}</td>
                        {columns.temp && <td className={`mono ${c.tempF && hasFever(c.tempF) ? 'a-hot' : ''}`}>{c.tempF ? temp(c.tempF) : '—'}</td>}
                        {columns.place && <td>{c.taluk ?? '—'}<small>{c.village}</small></td>}
                        <td><span className={`pill tone-${SEVERITY_TONE[c.severity]}`}>{SEVERITY_LABEL[c.severity]}</span></td>
                        <td>{STATUS_LABEL[c.status]}<small>{c.vet}</small></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {current && (
              <div className="a-drawer">
                <h3>{current.title}</h3>
                <p>Reported {when(current.reportedAt)}{current.animal ? ` · ${current.animal}` : ''}</p>
                {current.advice && <p><b>AI suggestion, not a diagnosis:</b> {current.advice}</p>}
              </div>
            )}
          </section>

          <section className="a-card" id="taluks">
            <h2>Taluk outbreak counts</h2>
            <ul className="a-taluks">
              {data.taluks.map((t) => (
                <li key={t.name}>
                  <span className={`a-dot a-dot-${t.risk}`} />
                  <span><b>{t.name}</b><small>{t.suspect}</small></span>
                  <Spark values={t.weekly} tone={t.risk} />
                  <span className="mono a-count">{t.active}<small>of {t.total}</small></span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="a-card" id="herd">
          <h2>Herd vitals</h2>
          <ul className="a-herd">
            {data.herd.map((a) => (
              <li key={a.tag}>
                <AnimalPhoto animal={a} className="a-thumb" />
                <span><b className="mono">{a.tag}</b><small>{a.name} · {a.breed}</small></span>
                <span className={`mono ${hasFever(a.tempF) ? 'a-hot' : ''}`}>{temp(a.tempF)}<small>{a.heartRate} bpm</small></span>
                <span className={`pill tone-${HEALTH_TONE[a.health]}`}>{HEALTH_LABEL[a.health]}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
