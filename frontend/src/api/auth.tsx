import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, BackendOfflineError } from './client'
import type { Role } from './types'

export interface Session {
  username: string
  role: Role
}

interface Auth {
  ready: boolean
  online: boolean
  session: Session | null
  /** Role shown with sample data while the backend is offline. */
  previewRole: Role
  setPreviewRole: (role: Role) => void
  login: (username: string, password: string) => Promise<Session>
  logout: () => Promise<void>
  expire: () => void
}

const STORAGE_KEY = 'kbn.session'
const AuthContext = createContext<Auth | null>(null)

function readStored(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}

function store(session: Session | null) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage blocked: the session lasts until reload */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [previewRole, setPreviewRole] = useState<Role>('farmer')

  const set = useCallback((next: Session | null) => {
    store(next)
    setSession(next)
  }, [])

  useEffect(() => {
    let live = true
    ;(async () => {
      const stored = readStored()
      try {
        if (!stored) await api.ping()
        else if (await api.sessionIsFor(stored.role)) live && setSession(stored)
        else store(null)
      } catch (error) {
        if (error instanceof BackendOfflineError) live && setOnline(false)
      }
      live && setReady(true)
    })()
    return () => {
      live = false
    }
  }, [])

  const value = useMemo<Auth>(
    () => ({
      ready,
      online,
      session,
      previewRole,
      setPreviewRole,
      async login(username, password) {
        try {
          const next = { username, role: await api.login(username, password) }
          setOnline(true)
          set(next)
          return next
        } catch (error) {
          if (error instanceof BackendOfflineError) setOnline(false)
          throw error
        }
      },
      async logout() {
        await api.logout().catch(() => undefined)
        set(null)
      },
      expire: () => set(null),
    }),
    [ready, online, session, previewRole, set],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs AuthProvider')
  return auth
}
