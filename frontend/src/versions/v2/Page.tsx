import { ArrowLeft, Camera, Check, ClipboardCheck, CloudSun, Droplets, HeartPulse, House, ListChecks, PawPrint, ShieldAlert, Siren, Syringe, Tag, Thermometer, Wheat, Wind } from 'lucide-react'
import { useState } from 'react'
import { careTasks, weather, type Animal, type CaseRow } from '../../api/livestock'
import { removeAnimalPhoto, setAnimalPhoto, useAnimalPhoto } from '../../api/photos'
import { isPending, useWorkspace, type Workspace } from '../../api/useWorkspace'
import { AllClear, AnimalPhoto, HEALTH_LABEL, HEALTH_TONE, hasFever, Loading, SEVERITY_LABEL, SEVERITY_TONE, STATUS_LABEL, Switcher, temp, today, when } from '../../components/shared'
import { ReportForm } from '../../components/field/ReportForm'
import './style.css'
import '../../components/field/field.css'

const FILTERS = [
  { id: 'all', label: 'All Cattle', Icon: PawPrint, test: () => true },
  { id: 'fever', label: 'Fever / FMD', Icon: Thermometer, test: (a: Animal) => hasFever(a.tempF) || a.suspect === 'Foot-and-mouth disease' },
  { id: 'quarantine', label: 'Quarantine', Icon: ShieldAlert, test: (a: Animal) => a.health === 'quarantine' || a.health === 'critical' },
  { id: 'vaccinated', label: 'Vaccinated', Icon: Syringe, test: (a: Animal) => a.vaccinated !== null },
]

export default function Page() {
  const data = useWorkspace()
  return (
    <>
      <Switcher data={data} />
      {data ? <Field data={data} /> : <Loading />}
    </>
  )
}

function PhotoControls({ tag }: { tag: string }) {
  const url = useAnimalPhoto(tag)
  const [error, setError] = useState('')
  const add = (file?: File) => {
    setError('')
    if (file) setAnimalPhoto(tag, file).catch(() => setError('That file could not be read as a photo.'))
  }
  return (
    <div className="f-photo-controls">
      <label className="btn f-file">
        <Camera size={20} aria-hidden />{url ? 'Replace photo' : 'Add photo'}
        <input type="file" accept="image/*" onChange={(e) => { add(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {url && <button className="btn" onClick={() => removeAnimalPhoto(tag)}>Remove</button>}
      <p className="small muted">Saved on this phone only.</p>
      {error && <p className="notice" role="alert">{error}</p>}
    </div>
  )
}

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

function Field({ data }: { data: Workspace }) {
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(data.herd[0].tag)
  const [sheet, setSheet] = useState(false)
  const [tasks, setTasks] = useState(careTasks)
  const [sent, setSent] = useState<CaseRow[]>([])
  const [notice, setNotice] = useState('')
  const isFarmer = data.role === 'farmer'

  const shown = data.herd.filter(FILTERS.find((f) => f.id === filter)!.test)
  const animal = data.herd.find((a) => a.tag === selected)!
  const pending = [...sent, ...data.cases].filter(isPending)
  const feverish = data.herd.filter((a) => hasFever(a.tempF)).length
  const isolated = data.herd.filter((a) => a.health === 'quarantine' || a.health === 'critical').length
  const open = (tag: string) => {
    setSelected(tag)
    setSheet(true)
  }

  return (
    <div className="f-page">
      <div className="f-backdrop" aria-hidden />
      <div className="f-phone">
        <header className="f-banner" id="home">
          <div className="f-hello glass">
            <span className="f-avatar" aria-hidden>{data.userName.replace(/^Dr\.\s*/, '').slice(0, 1).toUpperCase()}</span>
            <p>Namaskara<strong>{data.userName}</strong></p>
            <button className="f-round" aria-label={`${pending.length} open cases`} onClick={() => jump('cases')}>
              <Siren size={20} aria-hidden /><span className="mono">{pending.length}</span>
            </button>
          </div>
          <section className="f-weather glass">
            <div>
              <span className="pill">{weather.place}</span>
              <p className="f-temp">{weather.tempC}°C<small>{today({ day: 'numeric', month: 'long' })}</small></p>
              <div className="row">
                <span className="pill"><Wind size={14} aria-hidden />{weather.windKmh} km/h</span>
                <span className="pill"><Droplets size={14} aria-hidden />{weather.humidity}%</span>
                <span className="pill">{weather.sky}</span>
              </div>
            </div>
            <CloudSun size={68} className="f-sun" aria-hidden />
          </section>
          <div className="f-duo">
            <section className="glass"><span><Thermometer size={17} aria-hidden />Running fever</span><p>{feverish} <small>of {data.herd.length}</small></p></section>
            <section className="glass"><span><ShieldAlert size={17} aria-hidden />Kept apart</span><p>{isolated} <small>animals</small></p></section>
          </div>
        </header>

        <section className="f-section" id="animals">
          <div className="f-title"><h2>My animals</h2><span className="mono small">{shown.length}</span></div>
          <div className="f-filters" role="group" aria-label="Filter animals">
            {FILTERS.map(({ id, label, Icon }) => (
              <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                <span><Icon size={24} aria-hidden /></span>{label}
              </button>
            ))}
          </div>
          <ul className="f-list">
            {shown.map((a) => (
              <li key={a.tag}>
                <button className="f-animal" aria-pressed={selected === a.tag} onClick={() => open(a.tag)}>
                  <AnimalPhoto animal={a} className="f-photo" />
                  <span className="f-info">
                    <strong>{a.name}</strong>
                    <span className="mono f-tag">{a.tag}</span>
                    <span className="f-pills">
                      <span className={`pill tone-${HEALTH_TONE[a.health]}`}>{HEALTH_LABEL[a.health]}</span>
                      <span className={`pill mono ${hasFever(a.tempF) ? 'tone-red' : 'f-pill-sky'}`}>{temp(a.tempF)}</span>
                    </span>
                    <span className="small muted">{a.breed} · {a.village}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="f-section" id="checklist">
          <div className="f-title">
            <h2>Daily care checklist</h2>
            <span className="small"><span className="mono">{tasks.filter((t) => t.done).length} / {tasks.length}</span> done</span>
          </div>
          <ul className="f-list">
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="f-task">
                  <span className="f-task-icon">{task.tag ? <Tag size={22} aria-hidden /> : <Wheat size={22} aria-hidden />}</span>
                  <span>
                    <span className="pill f-pill-sky mono">{task.time}</span>
                    <span className="f-task-text">{task.text}</span>
                    {task.tag && <span className="mono f-tag">{task.tag}</span>}
                  </span>
                  <input type="checkbox" checked={task.done} onChange={() => setTasks(tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))} />
                  <span className="f-box" aria-hidden><Check size={18} /></span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section className="f-section" id="cases">
          <div className="f-title"><h2>Reported cases</h2><span className="small">{pending.length} open</span></div>
          {isFarmer && <ReportForm onSent={(row, message) => { setSent((rows) => [row, ...rows]); setNotice(message) }} />}
          {notice && <p className="f-sent" role="status">{notice}</p>}
          {pending.length === 0 ? <AllClear text="No cases are waiting." /> : (
            <ul className="f-list">
              {pending.map((c) => (
                <li key={c.id} className="f-case">
                  <span className="f-title"><strong>{c.title}</strong><span className="mono f-tag">#{c.id}</span></span>
                  <span className="f-pills">
                    <span className={`pill tone-${SEVERITY_TONE[c.severity]}`}>{SEVERITY_LABEL[c.severity]}</span>
                    <span className="pill f-pill-sky">{STATUS_LABEL[c.status]}</span>
                    {c.tag && <span className="pill mono">{c.tag}</span>}
                  </span>
                  {c.images && c.images.length > 0 && (
                    <span className="f-shots">
                      {c.images.map((src) => (
                        <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Farmer's photo for case ${c.id}`} /></a>
                      ))}
                    </span>
                  )}
                  <span className="small muted">{[c.village, c.reportedAt && when(c.reportedAt), c.vet].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <nav className="f-nav glass" aria-label="Sections">
          <button onClick={() => jump('home')}><House size={21} aria-hidden />Home</button>
          <button onClick={() => jump('animals')}><PawPrint size={21} aria-hidden />Animals</button>
          <button className="f-fab" onClick={() => open(data.herd[0].tag)} aria-label="Open the most urgent animal"><HeartPulse size={28} /></button>
          <button onClick={() => jump('checklist')}><ListChecks size={21} aria-hidden />Care</button>
          <button onClick={() => jump('cases')}><ClipboardCheck size={21} aria-hidden />Cases</button>
        </nav>
      </div>

      <aside className={`f-detail glass ${sheet ? 'is-open' : ''}`} aria-label={`${animal.name} record`}>
        <div className="f-hero">
          <AnimalPhoto animal={animal} className="f-hero-photo" />
          <button className="f-back" onClick={() => setSheet(false)} aria-label="Back to list"><ArrowLeft size={22} /></button>
          <div className="f-hero-card">
            <h2>{animal.name}</h2>
            <p className="mono">{animal.tag}</p>
            <div className="f-pills">
              <span className={`pill tone-${HEALTH_TONE[animal.health]}`}>{HEALTH_LABEL[animal.health]}</span>
              <span className="pill f-pill-sky">{animal.breed}</span>
              <span className="pill">{animal.sex}, {animal.age}</span>
            </div>
          </div>
        </div>
        {isFarmer && <PhotoControls tag={animal.tag} />}
        <h3>Vitals</h3>
        <dl className="f-tiles">
          <div className="f-cream"><dt><Thermometer size={17} aria-hidden />Body temp</dt><dd className="mono">{temp(animal.tempF)}</dd></div>
          <div className="f-blue"><dt><HeartPulse size={17} aria-hidden />Heart rate</dt><dd className="mono">{animal.heartRate}<small>bpm</small></dd></div>
          <div className="f-mint"><dt><Wheat size={17} aria-hidden />Rumination</dt><dd className="mono">{animal.rumination}<small>/hr</small></dd></div>
        </dl>
        <h3>Symptoms</h3>
        <div className="f-pills">
          {animal.symptoms.length ? animal.symptoms.map((s) => <span key={s} className="pill tone-yellow">{s}</span>) : <span className="pill tone-green">None recorded</span>}
        </div>
        <dl className="f-facts">
          {animal.suspect && <div><dt>Suspected</dt><dd>{animal.suspect} (vet to confirm)</dd></div>}
          <div><dt>Owner</dt><dd>{animal.owner}</dd></div>
          <div><dt>Village</dt><dd>{animal.village}, {animal.taluk}</dd></div>
          <div><dt>Location</dt><dd className="mono">{animal.lat.toFixed(3)}, {animal.lng.toFixed(3)}</dd></div>
          <div><dt>Last vaccine</dt><dd>{animal.vaccinated ?? 'None on record'}</dd></div>
          <div><dt>Last check</dt><dd>{when(animal.checked)}</dd></div>
        </dl>
      </aside>
    </div>
  )
}
