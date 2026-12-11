import type * as T from './types'

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/backend'

export class BackendOfflineError extends Error {
  constructor() {
    super('The backend server is not reachable.')
  }
}
export class UnauthenticatedError extends Error {
  constructor() {
    super('Your session has ended. Sign in again.')
  }
}
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(API_BASE + path, { credentials: 'same-origin', ...init })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new BackendOfflineError()
  }
  if (res.headers.get('x-backend-offline')) throw new BackendOfflineError()
  return res
}

const finalPath = (res: Response) => new URL(res.url).pathname.slice(API_BASE.length)
const wasSentToLogin = (res: Response) => res.redirected && finalPath(res) === '/login'

/** Errors have no single shape (contract section 4), so check in this order. */
async function json<R>(path: string, init?: RequestInit): Promise<R> {
  const res = await send(path, init)
  if (wasSentToLogin(res)) throw new UnauthenticatedError()
  if (!res.headers.get('content-type')?.includes('application/json')) {
    throw new ApiError(res.status, `The server returned an error page (${res.status}).`)
  }
  const body = await res.json()
  if (!res.ok || body?.success === false) {
    throw new ApiError(res.status, body?.error ?? `Request failed (${res.status}).`)
  }
  return body as R
}

const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

type Fields = Record<string, string | number | undefined>

const encode = (fields: Fields) => {
  const params = new URLSearchParams()
  // Omit blanks: an empty number field is a server 500 (contract 3.1).
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return params
}

/** Form actions answer with a redirect to an HTML page. Returns the page we landed on. */
async function form(path: string, body: URLSearchParams | FormData): Promise<string> {
  const res = await send(path, { method: 'POST', body })
  if (wasSentToLogin(res) && path !== '/signup') throw new UnauthenticatedError()
  if (!res.ok) {
    let message = `The server rejected the form (${res.status}).`
    if (res.headers.get('content-type')?.includes('application/json')) {
      const body = await res.json().catch(() => null)
      if (typeof body?.error === 'string') message = body.error
    }
    throw new ApiError(res.status, message)
  }
  return finalPath(res)
}

export const ROLE_HOME: Record<T.Role, string> = {
  farmer: '/farmer/dashboard',
  vet: '/vet/dashboard',
  district_head: '/district/dashboard',
  state_head: '/state/dashboard',
}

export const api = {
  // Session ------------------------------------------------------------------
  async ping(): Promise<void> {
    await send('/favicon.ico')
  },
  /** There is no JSON login. The role is read from where the server redirects us. */
  async login(username: string, password: string): Promise<T.Role> {
    const path = await form('/login', encode({ username, password })).catch((error) => {
      if (error instanceof UnauthenticatedError) return '/login'
      throw error
    })
    const role = (Object.keys(ROLE_HOME) as T.Role[]).find((r) => ROLE_HOME[r] === path)
    if (!role) throw new ApiError(401, 'That username or password is not right.')
    return role
  },
  /** There is no "current user" endpoint, so probe the role's own page. */
  async sessionIsFor(role: T.Role): Promise<boolean> {
    const res = await send(ROLE_HOME[role])
    return res.ok && finalPath(res) === ROLE_HOME[role]
  },
  async logout(): Promise<void> {
    await send('/logout')
  },
  async signup(data: T.SignupRequest): Promise<void> {
    const path = await form('/signup', encode({ ...data }))
    if (path !== '/login') throw new ApiError(400, 'Sign up was refused. The username or email may be taken.')
  },

  // Farmer -------------------------------------------------------------------
  /** Slow: the AI pipeline runs inside the request. Do not allow a second submit. */
  async reportEmergency(report: T.EmergencyReport): Promise<number> {
    const body = new FormData()
    const { images = [], ...fields } = report
    for (const [key, value] of Object.entries(fields)) body.set(key, String(value))
    for (const image of images) body.append('images', image)
    const path = await form('/farmer/report-emergency', body)
    const id = /^\/incident\/(\d+)$/.exec(path)?.[1]
    if (!id) throw new ApiError(400, 'The report was not accepted.')
    return Number(id)
  },
  uploadUrl: (filename: string) => `${API_BASE}/uploads/${encodeURIComponent(filename)}`,

  // Veterinarian -------------------------------------------------------------
  vetIncidents: (status?: T.Status) =>
    json<{ success: true; incidents: T.VetIncident[] }>(
      `/api/vet/incidents${status ? `?status=${status}` : ''}`,
    ).then((r) => r.incidents),
  vetVerify: (request: T.VetVerifyRequest) =>
    json<T.VetVerifyResponse>('/api/vet/verify', jsonBody('POST', request)),
  vetAssign: (incidentId: number) => form(`/vet/assign/${incidentId}`, encode({})),
  vetSchedule: (incident_id: number, scheduled_date: string, notes?: string) =>
    form('/vet/schedule', encode({ incident_id, scheduled_date, notes })),
  vetResolve: (incidentId: number, vet_notes?: string) =>
    form(`/vet/resolve/${incidentId}`, encode({ vet_notes })),
  /** `farmerUserId` is a user id, not a farmer profile id. */
  vetSendMessage: (farmerUserId: number, content: string) =>
    form('/vet/send-message', encode({ farmer_id: farmerUserId, content })),
  /** Toggles the flag. */
  vetToggleBiosecurity: (farmerProfileId: number) =>
    form(`/vet/verify-biosecurity/${farmerProfileId}`, encode({})),

  // District and state -------------------------------------------------------
  districtDashboard: (districtId?: number) =>
    json<{ success: true; data: T.DistrictDashboard }>(
      `/api/district/dashboard${districtId ? `?district_id=${districtId}` : ''}`,
    ).then((r) => r.data),
  districtStats: (districtId: number) => json<T.DistrictStats>(`/api/district/${districtId}/stats`),
  districtVerifyVet: (vetProfileId: number) => form(`/district/verify-vet/${vetProfileId}`, encode({})),
  districtSendAlert: (alert: T.AlertForm) => form('/district/send-alert', encode({ ...alert })),
  stateDashboard: () =>
    json<{ success: true; data: T.StateDashboard }>('/api/state/dashboard').then((r) => r.data),
  stateInsights: () => json<T.Insight[]>('/state/ai-insights'),
  stateSendAlert: (alert: T.AlertForm) => form('/state/send-alert', encode({ ...alert })),

  // AI and voice -------------------------------------------------------------
  analyzeImage(image: File, language: T.Language = 'en', signal?: AbortSignal) {
    const body = new FormData()
    body.set('image', image)
    body.set('language', language)
    return json<T.AnalyzeImageResponse>('/api/analyze-image', { method: 'POST', body, signal })
  },
  ragQuery: (animal_type: T.AnimalType, symptoms: string, severity: T.Severity) =>
    json<{ success: true; data: T.RagResult }>(
      '/api/rag/query',
      jsonBody('POST', { animal_type, symptoms, severity }),
    ).then((r) => r.data),
  translate: (text: string) =>
    json<{ success: true; translated: string }>('/api/translate', jsonBody('POST', { text })),
  speechToText(audio: Blob, language: T.Language = 'kn') {
    const body = new FormData()
    body.set('audio', audio)
    body.set('language', language)
    return json<{ success: true; text: string }>('/api/voice/stt', { method: 'POST', body })
  },
  textToSpeech: (text: string, language: T.Language = 'kn') =>
    json<{ success: true; audio_url: string }>('/api/voice/tts', jsonBody('POST', { text, language })),

  // Messages and notifications ----------------------------------------------
  markMessagesRead: () => json<{ status: 'success' }>('/api/mark-messages-read', { method: 'POST' }),
  /** Includes other same-role users' items (contract 3.7). Do not display unfiltered. */
  notifications: (unreadOnly = false) =>
    json<{ success: true; notifications: T.Notification[]; unread_count: number }>(
      `/api/notifications?unread_only=${unreadOnly}`,
    ),
  markNotificationRead: (id: number) =>
    json<{ success: true; message: string; notification: T.Notification }>(
      `/api/notifications/${id}/read`,
      { method: 'PATCH' },
    ),
  markAllNotificationsRead: () =>
    json<{ success: true; message: string; count: number }>('/api/notifications/read-all', {
      method: 'PATCH',
    }),
}
