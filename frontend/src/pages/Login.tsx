import { AlertTriangle, Eye, EyeOff, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { BackendOfflineError } from '../api/client'
import { demoAccounts } from '../api/demo'
import type { Role } from '../api/types'
import { ROLE_LABEL } from '../components/shared'
import '../styles/login.css'

export function Login() {
  const { login, online, setPreviewRole } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fallback, setFallback] = useState(false)

  async function signIn(user: string, pass: string) {
    if (!online) return navigate('/v2')
    setBusy(true)
    setError(null)
    try {
      await login(user, pass)
      navigate('/v2')
    } catch (e) {
      if (e instanceof BackendOfflineError) navigate('/v2')
      else setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void signIn(username, password)
  }

  const preview = (role: Role) => {
    setPreviewRole(role)
    navigate('/v2')
  }

  // /images/login-bg.jpg fills the screen. Until that file exists, cow-mascot.jpg is
  // anchored left at full height so the face stays clear of the card.
  const src = fallback ? '/images/cow-mascot.jpg' : '/images/login-bg.jpg'

  return (
    <main className={`login ${fallback ? 'login-fallback' : ''}`}>
      {fallback && <img className="login-backdrop" src={src} alt="" aria-hidden />}
      <img className="login-photo" src={src} alt="" aria-hidden onError={() => setFallback(true)} />

      <section className="login-card glass">
        <header>
          <h1>Karnataka BioSecurity Network</h1>
          <p className="muted">Sign in to report and review livestock health.</p>
        </header>

        <form onSubmit={submit} className="stack">
          <label className="field">
            <span>Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label className="field">
            <span>Password</span>
            <span className="field-with-button">
              <input type={reveal ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" onClick={() => setReveal(!reveal)} aria-label={reveal ? 'Hide password' : 'Show password'}>
                {reveal ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </span>
          </label>
          {error && <p className="notice notice-urgent" role="alert"><AlertTriangle size={20} aria-hidden />{error}</p>}
          <button className="btn btn-primary" disabled={busy}>
            <LogIn size={20} aria-hidden />{busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {!online ? (
          <div className="stack">
            <p className="small">Open the demo workspace as</p>
            <div className="role-grid">
              {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
                <button key={role} className="btn" onClick={() => preview(role)}>{ROLE_LABEL[role]}</button>
              ))}
            </div>
          </div>
        ) : import.meta.env.DEV ? (
          <div className="stack">
            <p className="small">Test accounts</p>
            <div className="role-grid">
              {demoAccounts.map((a) => (
                <button key={a.role} className="btn" disabled={busy} onClick={() => signIn(a.username, a.password)}>{a.label}</button>
              ))}
            </div>
            <p className="small muted">District and state admins sign in with the password set in the backend’s .env file.</p>
          </div>
        ) : null}
      </section>
    </main>
  )
}
