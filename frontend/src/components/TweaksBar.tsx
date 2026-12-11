import { Check, Copy, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../api/auth'
import type { Role } from '../api/types'
import { ROLE_LABEL } from './shared'
import '../styles/tweaks.css'

const COLORS = [
  ['--color-canvas', 'Canvas'],
  ['--color-surface', 'Cards'],
  ['--color-ink', 'Text'],
  ['--color-forest', 'Primary'],
  ['--color-leaf', 'Accent'],
] as const

// Stacks are defined in tokens.css; these are only their keys and menu labels.
const PAIRS = [
  ['bricolage', 'hanken', 'Bricolage + Hanken'],
  ['baloo', 'nunito', 'Baloo + Nunito'],
  ['barlow', 'fira', 'Barlow Condensed + Fira'],
  ['newsreader', 'source', 'Newsreader + Source Sans'],
  ['atkinson', 'atkinson', 'Atkinson Hyperlegible'],
] as const

const RANGES = [
  ['--font-size-root', 'Base font size', 14, 20, 1, 'px', 16],
  ['--density', 'Padding density', 0.6, 1.5, 0.05, '', 1],
  ['--radius-scale', 'Corner radius', 0, 2, 0.1, '', 1],
] as const

// Kept per version, so one version's palette never leaks into another.
const keyFor = (path: string) => `kbn.tweaks.${path.slice(1) || 'root'}`
type Tweaks = Record<string, string>

function load(key: string): Tweaks {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}')
  } catch {
    return {}
  }
}

const computed = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Development only. Writes inline custom properties on <html>, which override tokens.css. */
export default function TweaksBar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const key = keyFor(pathname)
  const [store, setStore] = useState(() => ({ key, values: load(key) }))
  if (store.key !== key) setStore({ key, values: load(key) })
  const tweaks = store.values
  const setTweaks = (next: Tweaks | ((previous: Tweaks) => Tweaks)) =>
    setStore((s) => ({ key: s.key, values: typeof next === 'function' ? next(s.values) : next }))
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no')
  const [css, setCss] = useState('')
  const [, redraw] = useState(0)
  const { session, online, previewRole, setPreviewRole } = useAuth()

  useEffect(() => {
    const root = document.documentElement
    const names = [...COLORS.map((c) => c[0]), ...RANGES.map((r) => r[0]), '--font-sans', '--font-display']
    for (const name of names) {
      if (tweaks[name]) root.style.setProperty(name, tweaks[name])
      else root.style.removeProperty(name)
    }
    try {
      localStorage.setItem(store.key, JSON.stringify(store.values))
    } catch {
      /* storage blocked */
    }
  }, [tweaks, store])

  // Each variation has its own defaults, so re-read them after navigating.
  useEffect(() => {
    const frame = requestAnimationFrame(() => redraw((n) => n + 1))
    return () => cancelAnimationFrame(frame)
  }, [pathname, tweaks])

  const set = (name: string, value: string) => {
    setCopied('no')
    setTweaks((t) => ({ ...t, [name]: value }))
  }

  const exportCss = () => {
    const names = [...COLORS.map((c) => c[0]), '--font-display', '--font-sans', '--font-mono', ...RANGES.map((r) => r[0])]
    const selector = /^\/v[234]/.test(pathname) ? `:root[data-variant='${pathname.slice(1, 3)}']` : ':root'
    return `${selector} {\n${names.map((n) => `  ${n}: ${computed(n)};`).join('\n')}\n}\n`
  }

  const copy = async () => {
    const text = exportCss()
    try {
      await navigator.clipboard.writeText(text)
      setCss('')
      setCopied('yes')
    } catch {
      setCss(text)
      setCopied('failed')
    }
  }

  if (!open) {
    return (
      <button className="tweaks-toggle" onClick={() => setOpen(true)}>
        <SlidersHorizontal size={18} aria-hidden /> Tweaks
      </button>
    )
  }

  const font = computed('--font-sans')
  const pair = PAIRS.findIndex(([, body]) => font === computed(`--font-${body}`))

  return (
    <aside className="tweaks" aria-label="Design tweaks">
      <div className="row between">
        <strong>Tweaks</strong>
        <button className="btn" onClick={() => setOpen(false)} aria-label="Close tweaks"><X size={18} /></button>
      </div>

      <fieldset>
        <legend>Colors</legend>
        {COLORS.map(([name, label]) => (
          <label key={name}>
            {label}
            <input type="color" value={computed(name)} onChange={(e) => set(name, e.target.value)} />
          </label>
        ))}
      </fieldset>

      <label>
        Font pairing
        <select
          value={pair}
          onChange={(e) => {
            const [display, body] = PAIRS[Number(e.target.value)]
            setTweaks((t) => ({ ...t, '--font-display': `var(--font-${display})`, '--font-sans': `var(--font-${body})` }))
          }}
        >
          {PAIRS.map(([display, , label], i) => (<option key={display} value={i}>{label}</option>))}
        </select>
      </label>

      {RANGES.map(([name, label, min, max, step, unit, fallback]) => {
        const value = parseFloat(computed(name)) || fallback
        return (
          <label key={name}>
            <span>{label} <span className="mono">{value}{unit}</span></span>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(name, e.target.value + unit)} />
          </label>
        )
      })}

      {!session && !online && (
        <label>
          Preview role
          <select value={previewRole} onChange={(e) => setPreviewRole(e.target.value as Role)}>
            {Object.entries(ROLE_LABEL).map(([role, label]) => (<option key={role} value={role}>{label}</option>))}
          </select>
        </label>
      )}

      <div className="row">
        <button className="btn btn-primary" onClick={copy}>
          {copied === 'yes' ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          {copied === 'yes' ? 'Copied' : 'Copy CSS'}
        </button>
        <button className="btn" onClick={() => { setTweaks({}); setCopied('no'); setCss('') }}>
          <RotateCcw size={18} aria-hidden /> Reset
        </button>
      </div>
      {copied === 'failed' && (
        <label>
          Clipboard blocked. Select and copy:
          <textarea readOnly rows={8} className="mono" value={css} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </aside>
  )
}
