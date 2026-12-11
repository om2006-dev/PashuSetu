import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * The Flask app has no CORS headers and signs users in with a session cookie,
 * so the browser must see it as the same origin. Everything under /backend is
 * proxied to Flask, and Flask's redirects are kept under that prefix.
 */
function backendProxy(target: string): ProxyOptions {
  return {
    target,
    rewrite: (path) => path.replace(/^\/backend/, ''),
    configure(proxy) {
      proxy.on('proxyRes', (proxyRes) => {
        const location = proxyRes.headers.location
        if (location?.startsWith('/')) proxyRes.headers.location = `/backend${location}`
      })
      proxy.on('error', (_error, _req, res) => {
        if ('writeHead' in res && !res.headersSent) {
          res.writeHead(503, { 'x-backend-offline': '1' })
          res.end()
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const target = env.VITE_BACKEND_URL || 'http://127.0.0.1:5000'
  return {
    plugins: [react()],
    publicDir: '../public',
    server: { port: 5173, strictPort: true, proxy: { '/backend': backendProxy(target) } },
  }
})
