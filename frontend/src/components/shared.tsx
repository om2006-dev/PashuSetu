import { LogOut } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { FEVER_F, type Animal, type Health } from '../api/livestock'
import { useAnimalPhoto } from '../api/photos'
import type { RiskLevel, Role, Severity, Status } from '../api/types'
import type { Workspace } from '../api/useWorkspace'

export const ROLE_LABEL: Record<Role, string> = { farmer: 'Farmer', vet: 'Veterinarian', district_head: 'District admin', state_head: 'State admin' }
export const STATUS_LABEL: Record<Status, string> = {
  pending: 'Awaiting vet',
  assigned: 'Vet assigned',
  in_progress: 'Visit scheduled',
  resolved: 'Closed',
}
export const SEVERITY_LABEL: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
export const HEALTH_LABEL: Record<Health, string> = { critical: 'Critical', quarantine: 'Quarantine', watch: 'Watch', healthy: 'Healthy' }
export const RISK_LABEL: Record<RiskLevel, string> = { red: 'Outbreak', yellow: 'Monitor', green: 'Healthy' }
export const SEVERITY_TONE: Record<Severity, string> = { critical: 'red', high: 'red', medium: 'yellow', low: 'green' }
export const HEALTH_TONE: Record<Health, string> = { critical: 'red', quarantine: 'yellow', watch: 'yellow', healthy: 'green' }

export const temp = (value: number) => `${value.toFixed(1)}°F`
export const hasFever = (value: number) => value >= FEVER_F

const clock = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
export const when = (date: Date | null) => (date ? clock.format(date) : '—')

export const today = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options }).format(new Date())

/** Shows the farmer's own photo of the animal, or its ear tag until one is added. */
export function AnimalPhoto({ animal, className = '' }: { animal: Animal; className?: string }) {
  const url = useAnimalPhoto(animal.tag)
  if (!url) {
    return (
      <span className={`photo photo-tag ${className}`} role="img" aria-label={`Ear tag ${animal.tag}, no photo yet`}>
        <span className="eartag mono">{animal.tag.split('-').map((part) => <span key={part}>{part}</span>)}</span>
      </span>
    )
  }
  return <span className={`photo ${className}`} role="img" aria-label={`${animal.name}, ${animal.breed}`} style={{ backgroundImage: `url("${url}")` }} />
}

export function AllClear({ text }: { text: string }) {
  return (
    <figure className="allclear">
      <img src="/images/cow-mascot.jpg" alt="A cow looking into the camera" />
      <figcaption><strong>All clear</strong><span>{text}</span></figcaption>
    </figure>
  )
}

export function Loading() {
  return (
    <div className="loading" aria-busy="true" aria-label="Loading">
      <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
    </div>
  )
}

const VERSIONS = ['Ag-Ops', 'Field', 'Aerial', 'Ledger']

/** Shared pill bar. The quiet source note keeps demo records from passing as real ones. */
export function Switcher({ data }: { data: Workspace | null }) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const source = !data ? '' : data.liveCases ? 'Live cases · demo herd' : data.liveDistricts ? 'Live districts · demo records' : 'Demo data'
  return (
    <header className="switcher">
      <span className="switcher-brand">BioSecurity Network</span>
      <nav aria-label="Design version">
        {VERSIONS.map((name, i) => (
          <NavLink key={name} to={`/v${i + 1}`}><span className="mono">v{i + 1}</span><span className="switcher-name">{name}</span></NavLink>
        ))}
      </nav>
      <div className="switcher-end">
        <span className="switcher-source">{source}</span>
        {session ? (
          <button onClick={() => logout().then(() => navigate('/login'))}><LogOut size={16} aria-hidden />Sign out</button>
        ) : (
          <NavLink to="/login">Sign in</NavLink>
        )}
      </div>
    </header>
  )
}
