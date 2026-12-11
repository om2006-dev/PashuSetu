// The pieces every version of the farmer home is arranged from.
import { Camera, CheckCircle2, Eye, Lightbulb, Megaphone, ShieldCheck, ShieldX, Syringe, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { messages, profile, TIPS, vaccinations, type Vaccination } from '../../api/farmer'
import type { CaseRow } from '../../api/livestock'
import { removeAnimalPhoto, setAnimalPhoto, useAnimalPhoto } from '../../api/photos'
import { AllClear, SEVERITY_LABEL, SEVERITY_TONE, STATUS_LABEL, when } from '../../components/shared'

const DAY = 86_400_000
const date = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
export const daysUntil = (d: Date) => Math.round((d.getTime() - Date.now()) / DAY)
export const open = (cases: CaseRow[]) => cases.filter((c) => c.status !== 'resolved')
export const dueSoon = () => vaccinations.filter((v) => v.next_due_date && daysUntil(v.next_due_date) <= 30)

/** Farm status is the worst unresolved case (design brief 2.5). */
export function FarmBadge({ cases }: { cases: CaseRow[] }) {
  const active = open(cases)
  const urgent = active.some((c) => c.severity === 'high' || c.severity === 'critical')
  const [tone, Icon, label] = urgent
    ? (['red', TriangleAlert, 'Urgent'] as const)
    : active.length
      ? (['yellow', Eye, 'Monitor'] as const)
      : (['green', CheckCircle2, 'Healthy'] as const)
  return <span className={`pill tone-${tone}`}><Icon size={16} aria-hidden />{label}</span>
}

export function FarmCard({ cases }: { cases: CaseRow[] }) {
  const photo = useAnimalPhoto('farm')
  const [error, setError] = useState('')
  return (
    <section className="fm-card fm-farm">
      <div className="fm-farm-photo" style={photo ? { backgroundImage: `url("${photo}")` } : undefined}>
        <label className="btn f-file">
          <Camera size={18} aria-hidden />{photo ? 'Replace photo' : 'Add farm photo'}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              setError('')
              if (file) setAnimalPhoto('farm', file).catch(() => setError('That file could not be read as a photo.'))
              e.target.value = ''
            }}
          />
        </label>
        {photo && <button className="btn" onClick={() => removeAnimalPhoto('farm')}>Remove</button>}
      </div>
      <h2>{profile.farm_name}</h2>
      <p className="muted">{profile.village}, {profile.taluka} · {profile.district}</p>
      <div className="fm-pills">
        <FarmBadge cases={cases} />
        <span className="pill">{profile.animal_count} {profile.livestock_type}</span>
        <span className="pill">{profile.farm_size} acres</span>
        <span className="pill">
          {profile.is_biosecure ? <ShieldCheck size={16} aria-hidden /> : <ShieldX size={16} aria-hidden />}
          {profile.is_biosecure ? 'Biosecure' : 'Not yet biosecure'}
        </span>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
    </section>
  )
}

export function CaseList({ cases }: { cases: CaseRow[] }) {
  if (!cases.length) return <AllClear text="You have not reported any cases." />
  return (
    <ul className="fm-list">
      {cases.map((c) => (
        <li key={c.id} className="fm-card">
          <div className="fm-line"><strong>{c.title}</strong><span className="mono small muted">#{c.id}</span></div>
          <div className="fm-pills">
            {c.status === 'resolved' ? (
              <span className="pill">{c.verified ? 'Verified by vet' : c.verified === false ? 'Rejected by vet' : 'Resolved'}</span>
            ) : (
              <>
                <span className={`pill tone-${SEVERITY_TONE[c.severity]}`}>{SEVERITY_LABEL[c.severity]}</span>
                <span className="pill">{STATUS_LABEL[c.status]}</span>
              </>
            )}
          </div>
          {c.images && c.images.length > 0 && (
            <span className="f-shots">
              {c.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Photo for case ${c.id}`} /></a>)}
            </span>
          )}
          <p className="small muted">{[c.reportedAt && when(c.reportedAt), c.vet].filter(Boolean).join(' · ')}</p>
        </li>
      ))}
    </ul>
  )
}

const dueText = (v: Vaccination) => {
  if (!v.next_due_date) return 'No next date'
  const days = daysUntil(v.next_due_date)
  return days < 0 ? `Overdue by ${-days} days` : days === 0 ? 'Due today' : `Due in ${days} days`
}
const dueTone = (v: Vaccination) => {
  if (!v.next_due_date) return ''
  const days = daysUntil(v.next_due_date)
  return days < 0 ? 'tone-red' : days <= 30 ? 'tone-yellow' : 'tone-green'
}

export function VaccineList({ list = vaccinations }: { list?: Vaccination[] }) {
  return (
    <ul className="fm-list">
      {list.map((v) => (
        <li key={v.id} className="fm-card fm-icon-row">
          <span className="fm-icon"><Syringe size={22} aria-hidden /></span>
          <span>
            <strong>{v.vaccine_name}</strong>
            <span className="small muted">Given {date(v.date_given)}{v.next_due_date && ` · next ${date(v.next_due_date)}`}</span>
            <span className={`pill ${dueTone(v)}`}>{dueText(v)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

const MESSAGE_LABEL = { general: 'Message', alert: 'Alert', emergency: 'Emergency' }

export function MessageList() {
  return (
    <ul className="fm-list">
      {messages.map((m) => (
        <li key={m.id} className="fm-card fm-icon-row">
          <span className="fm-icon"><Megaphone size={22} aria-hidden /></span>
          <span>
            <strong>{m.title}</strong>
            <span>{m.content}</span>
            <span className="fm-pills">
              <span className={`pill ${m.message_type === 'emergency' ? 'tone-red' : m.message_type === 'alert' ? 'tone-yellow' : ''}`}>{MESSAGE_LABEL[m.message_type]}</span>
              <span className="small muted">{date(m.created_at)}</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Tips() {
  const [kn, setKn] = useState(false)
  return (
    <div className="fm-tips-wrap">
      <div className="fm-lang" role="group" aria-label="Tip language">
        <button aria-pressed={!kn} onClick={() => setKn(false)}>English</button>
        <button aria-pressed={kn} lang="kn" onClick={() => setKn(true)}>ಕನ್ನಡ</button>
      </div>
      <ul className="fm-tips" lang={kn ? 'kn' : 'en'}>
        {TIPS.map((tip) => (
          <li key={tip.title_en} className="fm-card">
            <Lightbulb size={22} aria-hidden />
            <strong>{kn ? tip.title_kn : tip.title_en}</strong>
            <p>{kn ? tip.desc_kn : tip.desc_en}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Section({ id, title, note, children }: { id?: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="fm-section" id={id}>
      <div className="fm-line"><h2>{title}</h2>{note && <span className="small muted">{note}</span>}</div>
      {children}
    </section>
  )
}
