import { LogOut } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../api/auth'

/** Pill bar for choosing between the versions of one page. */
export function PageBar({ title, base, versions }: { title: string; base: string; versions: string[] }) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <header className="switcher">
      <span className="switcher-brand">{title}</span>
      <nav aria-label={`${title} versions`}>
        {versions.map((name, i) => {
          const letter = String.fromCharCode(97 + i)
          return (
            <NavLink key={name} to={`${base}/${letter}`}><span className="mono">{letter.toUpperCase()}</span><span className="switcher-name">{name}</span></NavLink>
          )
        })}
      </nav>
      <div className="switcher-end">
        <span className="switcher-source">Demo data</span>
        {session ? (
          <button onClick={() => logout().then(() => navigate('/login'))}><LogOut size={16} aria-hidden />Sign out</button>
        ) : (
          <NavLink to="/login">Sign in</NavLink>
        )}
      </div>
    </header>
  )
}
