import { useEffect, useState } from 'react'
import { useAuth } from './auth'
import { api, UnauthenticatedError } from './client'
import * as sample from './livestock'
import type { CaseRow } from './livestock'
import type { HeatmapPoint, OutbreakEvent, Role, Severity, VetIncident } from './types'

export interface Workspace {
  role: Role
  userName: string
  district: string
  cases: CaseRow[]
  herd: sample.Animal[]
  taluks: sample.Taluk[]
  districts: HeatmapPoint[]
  trend: number[]
  /** Where the case list and district totals came from. Herd records are always sample. */
  liveCases: boolean
  liveDistricts: boolean
}

const RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }
const RISK = { red: 0, yellow: 1, green: 2 }

export const isPending = (c: CaseRow) => c.status !== 'resolved'

export const triageOrder = (a: CaseRow, b: CaseRow) =>
  Number(!isPending(a)) - Number(!isPending(b)) || RANK[a.severity] - RANK[b.severity] || b.id - a.id

/** The backend sends IST without a zone marker. */
const ist = (value: string) => new Date(`${value.replace(' ', 'T')}+05:30`)

// Live records carry only what the backend sends: no ear tag, breed or temperature is added.
const fromVet = (i: VetIncident): CaseRow => ({
  id: i.id,
  title: i.title,
  animal: i.animal_type,
  symptoms: i.symptoms ?? '',
  severity: i.severity,
  status: i.status,
  verified: i.vet_verified,
  reportedAt: ist(i.created_at),
  vet: i.vet_correction?.vet_username,
  advice: i.rag_data?.vet_summary.immediate_precautions,
  images: i.images.map(api.uploadUrl),
})

const fromEvent = (e: OutbreakEvent): CaseRow => ({
  id: e.incident_id,
  title: e.symptoms || `Case ${e.incident_id}`,
  animal: e.animal_type,
  symptoms: e.symptoms ?? '',
  severity: e.severity,
  status: e.status,
  verified: e.vet_verified,
  reportedAt: null,
  village: e.village,
  taluk: e.taluka,
})

/** Any failure falls back to sample data without an alert; an ended session does not. */
async function attempt<T>(call: () => Promise<T>): Promise<T | null> {
  try {
    return await call()
  } catch (error) {
    if (error instanceof UnauthenticatedError) throw error
    console.debug('Using sample data:', error)
    return null
  }
}

async function load(role: Role, userName: string, signedIn: boolean): Promise<Workspace> {
  let cases: CaseRow[] | null = null
  let district = 'Mysuru'
  let districts: HeatmapPoint[] | null = null

  if (signedIn) {
    const [state, vet, own] = await Promise.all([
      attempt(api.stateDashboard),
      role === 'vet' ? attempt(() => api.vetIncidents()) : null,
      role === 'district_head' ? attempt(() => api.districtDashboard()) : null,
    ])
    districts = state?.heatmap_points ?? null
    if (vet) {
      cases = vet.map(fromVet)
      district = 'Your district'
    }
    if (own) {
      cases = own.outbreak_events.map(fromEvent)
      district = own.district_name
    }
  }

  return {
    role,
    userName,
    district,
    cases: [...(cases ?? sample.sampleCases)].sort(triageOrder),
    herd: sample.herd,
    taluks: sample.taluks,
    districts: [...(districts ?? sample.sampleDistricts)].sort((a, b) => RISK[a.risk] - RISK[b.risk] || b.cases - a.cases),
    trend: sample.sampleTrend,
    liveCases: cases !== null,
    liveDistricts: districts !== null,
  }
}

const DEMO_NAME: Record<Role, string> = {
  farmer: 'Mahadevappa',
  vet: 'Dr. K. Shwetha',
  district_head: 'District officer',
  state_head: 'State officer',
}

export function useWorkspace(): Workspace | null {
  const { session, online, previewRole, expire } = useAuth()
  const role = session?.role ?? previewRole
  const userName = session?.username ?? DEMO_NAME[role]
  const signedIn = Boolean(session) && online
  const [data, setData] = useState<Workspace | null>(null)

  useEffect(() => {
    let live = true
    load(role, userName, signedIn)
      .then((next) => live && setData(next))
      .catch(() => live && expire())
    return () => {
      live = false
    }
  }, [role, userName, signedIn, expire])

  return data
}
