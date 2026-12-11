import { Fragment, useState } from 'react'
import { isPending, useWorkspace, type Workspace } from '../../api/useWorkspace'
import { AllClear, HEALTH_LABEL, HEALTH_TONE, hasFever, Loading, RISK_LABEL, SEVERITY_LABEL, SEVERITY_TONE, STATUS_LABEL, Switcher, temp, today, when } from '../../components/shared'
import './style.css'

export default function Page() {
  const data = useWorkspace()
  return (
    <>
      <Switcher data={data} />
      {data ? <Ledger data={data} /> : <Loading />}
    </>
  )
}

function Ledger({ data }: { data: Workspace }) {
  const [open, setOpen] = useState<number | null>(null)
  const pending = data.cases.filter(isPending)
  const outbreaks = data.taluks.filter((t) => t.risk === 'red')
  const fever = data.herd.filter((a) => hasFever(a.tempF))
  const cover = Math.round(data.taluks.reduce((s, t) => s + t.vaccinatedPct, 0) / data.taluks.length)
  const worst = data.taluks[0]
  const totals = data.taluks.reduce((s, t) => ({ active: s.active + t.active, total: s.total + t.total }), { active: 0, total: 0 })

  const figures = [
    { label: 'Cases open', value: pending.length, note: `${pending.filter((c) => c.status === 'pending').length} awaiting a veterinarian` },
    { label: 'Taluks in outbreak', value: outbreaks.length, note: outbreaks.map((t) => t.name).join(', ') || 'None' },
    { label: 'Animals febrile', value: fever.length, note: `of ${data.herd.length} under watch` },
    { label: 'Vaccination, per cent', value: cover, note: `lowest: ${worst.name}, ${worst.vaccinatedPct}` },
  ]

  return (
    <main className="l-sheet">
      <header className="l-mast">
        <div className="l-folio mono">
          <span>{today({ weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</span>
          <span>District register · {data.district}</span>
          <span>Compiled for {data.userName}</span>
        </div>
        <h1>The Outbreak Ledger</h1>
        <div className="l-lede">
          <p>{worst.suspect} is suspected around {worst.village}, {worst.name} taluk: {worst.active} active cases within {worst.radiusKm} km. Veterinary confirmation is pending.</p>
          <span className="l-stamp mono">{RISK_LABEL[worst.risk]}<small>{worst.name}</small></span>
        </div>
      </header>

      <dl className="l-figures">
        {figures.map((f) => (
          <div key={f.label}>
            <dt className="mono">{f.label}</dt>
            <dd>{f.value}</dd>
            <dd className="l-note">{f.note}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2>Triage register</h2>
        {pending.length === 0 && <AllClear text="No cases are waiting." />}
        <div className="l-scroll">
          <table className="l-table">
            <thead className="mono">
              <tr><th>No.</th><th>Ear tag / breed</th><th>Presenting signs</th><th className="l-r">Temp</th><th>Place</th><th>Grade</th><th>Disposition</th></tr>
            </thead>
            <tbody>
              {data.cases.map((c) => (
                <Fragment key={c.id}>
                  <tr className={isPending(c) ? '' : 'l-closed'}>
                    <td><button className="mono" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>{c.id}</button></td>
                    <td><span className="mono">{c.tag ?? '—'}</span><small>{c.breed ?? c.animal}</small></td>
                    <td>{c.symptoms || c.title}</td>
                    <td className={`l-r mono ${c.tempF && hasFever(c.tempF) ? 'tone-red' : ''}`}>{c.tempF ? temp(c.tempF) : '—'}</td>
                    <td>{c.village ?? '—'}<small>{c.taluk}</small></td>
                    <td><span className={`l-grade mono tone-${SEVERITY_TONE[c.severity]}`}>{SEVERITY_LABEL[c.severity]}</span></td>
                    <td>{STATUS_LABEL[c.status]}<small>{c.vet}</small></td>
                  </tr>
                  {open === c.id && (
                    <tr className="l-entry">
                      <td />
                      <td colSpan={6}>
                        <strong>{c.title}.</strong> Entered {when(c.reportedAt)}.
                        {c.advice && <> <em>AI suggestion, not a diagnosis:</em> {c.advice}</>}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="l-columns">
        <section>
          <h2>Taluk returns</h2>
          <div className="l-scroll">
            <table className="l-table l-narrow">
              <thead className="mono"><tr><th>Taluk</th><th>Eight weeks</th><th className="l-r">Active</th><th className="l-r">Total</th><th className="l-r">Vacc. %</th><th>Standing</th></tr></thead>
              <tbody>
                {data.taluks.map((t) => (
                  <tr key={t.name}>
                    <td><b>{t.name}</b><small>{t.village}</small></td>
                    <td>
                      <span className="l-bars" role="img" aria-label={`Weekly cases: ${t.weekly.join(', ')}`}>
                        {t.weekly.map((v, i) => <i key={i} style={{ height: `${Math.max(6, (v / 14) * 100)}%` }} />)}
                      </span>
                    </td>
                    <td className="l-r mono">{t.active}</td>
                    <td className="l-r mono">{t.total}</td>
                    <td className="l-r mono">{t.vaccinatedPct}</td>
                    <td><span className={`l-grade mono tone-${t.risk}`}>{RISK_LABEL[t.risk]}</span></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td>All taluks</td><td /><td className="l-r mono">{totals.active}</td><td className="l-r mono">{totals.total}</td><td className="l-r mono">{cover}</td><td /></tr></tfoot>
            </table>
          </div>
        </section>

        <section>
          <h2>District schedule</h2>
          <ol className="l-districts">
            {data.districts.slice(0, 8).map((d) => (
              <li key={d.district}>
                <span>{d.district}</span>
                <i aria-hidden />
                <span className="mono">{d.cases}</span>
                <span className={`mono tone-${d.risk}`}>{RISK_LABEL[d.risk]}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section>
        <h2>Animals under observation</h2>
        <div className="l-scroll">
          <table className="l-table">
            <thead className="mono"><tr><th>Ear tag</th><th>Name, breed, age</th><th className="l-r">Temp</th><th className="l-r">Pulse</th><th>Coordinates</th><th>Owner</th><th>Condition</th></tr></thead>
            <tbody>
              {data.herd.map((a) => (
                <tr key={a.tag}>
                  <td className="mono">{a.tag}</td>
                  <td>{a.name}<small>{a.breed}, {a.age}</small></td>
                  <td className={`l-r mono ${hasFever(a.tempF) ? 'tone-red' : ''}`}>{temp(a.tempF)}</td>
                  <td className="l-r mono">{a.heartRate}</td>
                  <td className="mono">{a.lat.toFixed(3)}, {a.lng.toFixed(3)}</td>
                  <td>{a.owner}<small>{a.village}</small></td>
                  <td><span className={`l-grade mono tone-${HEALTH_TONE[a.health]}`}>{HEALTH_LABEL[a.health]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
