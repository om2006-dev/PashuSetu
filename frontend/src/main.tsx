import { lazy, StrictMode, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './api/auth'
import { Loading } from './components/shared'
import FarmerHome from './pages/farmer/Home'
import { Login } from './pages/Login'
import './styles/tokens.css'
import './styles/base.css'
import V1 from './versions/v1/Page'
import V2 from './versions/v2/Page'
import V3 from './versions/v3/Page'
import V4 from './versions/v4/Page'

// Not loaded at all in a production build.
const TweaksBar = import.meta.env.DEV ? lazy(() => import('./components/TweaksBar')) : null

function VariantAttribute() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    // Pages built after the v2 pick share its theme.
    document.documentElement.dataset.variant = /^\/(v\d|login)/.test(pathname) ? pathname.slice(1) : 'field'
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Signed-in users see their data. Without a session, only an unreachable backend opens the demo. */
function Guard({ children }: { children: ReactNode }) {
  const { ready, online, session } = useAuth()
  if (!ready) return <Loading />
  if (!session && online) return <Navigate to="/login" replace />
  return children
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <VariantAttribute />
        <Routes>
          <Route path="/login" element={<Login />} />
          {[V1, V2, V3, V4].map((Page, i) => (
            <Route key={i} path={`/v${i + 1}`} element={<Guard><Page /></Guard>} />
          ))}
          <Route path="/farmer/home/:version?" element={<Guard><FarmerHome /></Guard>} />
          <Route path="*" element={<Navigate to="/v2" replace />} />
        </Routes>
        {TweaksBar && <Suspense fallback={null}><TweaksBar /></Suspense>}
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
