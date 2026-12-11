import { useState } from 'react'

/** Segmented half-dial: one bar per slice of the herd. */
export function Gauge({ parts, value, label }: {
  parts: { tone: 'green' | 'yellow' | 'red'; count: number }[]
  value: string
  label: string
}) {
  const total = parts.reduce((sum, p) => sum + p.count, 0) || 1
  const SEGMENTS = 25
  const tones: string[] = []
  let running = 0
  for (const part of parts) {
    running += part.count
    while (tones.length < Math.round((running / total) * SEGMENTS)) tones.push(part.tone)
  }
  return (
    <div className="gauge">
      <svg viewBox="0 0 220 118" role="img" aria-label={`${label}: ${value}`}>
        {tones.map((tone, i) => (
          <rect key={i} className={`gauge-${tone}`} x="12" y="104" width="34" height="9" rx="3" transform={`rotate(${(i * 180) / (SEGMENTS - 1)} 110 108.5)`} />
        ))}
      </svg>
      <p><strong>{value}</strong><span>{label}</span></p>
    </div>
  )
}

/** Smooth line through the points, as cubic segments. */
function smooth(points: [number, number][]) {
  return points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [px, py] = points[i - 1]
    const mid = (px + x) / 2
    return `${path} C${mid} ${py} ${mid} ${y} ${x} ${y}`
  }, '')
}

export function TrendChart({ values }: { values: number[] }) {
  const [at, setAt] = useState(values.length - 1)
  const max = Math.ceil(Math.max(...values) / 10) * 10 || 10
  const points = values.map((v, i): [number, number] => [(i / (values.length - 1)) * 100, 100 - (v / max) * 100])
  const line = smooth(points)
  const week = (i: number) => (i === values.length - 1 ? 'This week' : `${values.length - 1 - i} wk ago`)

  return (
    <div className="trend">
      <div className="trend-axis mono" aria-hidden>{[max, max / 2, 0].map((v) => <span key={v}>{v}</span>)}</div>
      <div
        className="trend-plot"
        tabIndex={0}
        role="slider"
        aria-label="New reports per week"
        aria-valuemin={0}
        aria-valuemax={values.length - 1}
        aria-valuenow={at}
        aria-valuetext={`${week(at)}: ${values[at]} reports`}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setAt(Math.round(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * (values.length - 1)))
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setAt(Math.max(0, at - 1))
          if (e.key === 'ArrowRight') setAt(Math.min(values.length - 1, at + 1))
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="trend-stop-top" />
              <stop offset="1" className="trend-stop-end" />
            </linearGradient>
          </defs>
          <path d={`${line} L100 100 L0 100 Z`} fill="url(#trend-fill)" />
          <path d={line} className="trend-line" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="trend-dot" style={{ left: `${points[at][0]}%`, top: `${points[at][1]}%` }} />
        <span className="trend-tip" style={{ left: `${points[at][0]}%`, top: `${points[at][1]}%`, translate: `${-points[at][0]}% -140%` }}>
          {week(at)}
          <strong className="mono">{values[at]}</strong>
        </span>
      </div>
    </div>
  )
}

export function Spark({ values, tone }: { values: number[]; tone: string }) {
  const max = Math.max(...values, 1)
  const points = values.map((v, i): [number, number] => [(i / (values.length - 1)) * 60, 22 - (v / max) * 20])
  return (
    <svg className={`spark spark-${tone}`} viewBox="0 0 60 24" aria-label={`8 week trend, now ${values.at(-1)}`} role="img">
      <path d={smooth(points)} />
    </svg>
  )
}
