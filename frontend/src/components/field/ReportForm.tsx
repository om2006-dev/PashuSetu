import { Camera, Send, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../../api/auth'
import { api } from '../../api/client'
import type { CaseRow } from '../../api/livestock'
import { toJpeg } from '../../api/photos'
import type { AnimalType, Severity } from '../../api/types'

interface Picked {
  file: File
  url: string
}

/** Everything sent here is typed or photographed by the farmer; no demo values are filled in. */
export function ReportForm({ onSent }: { onSent: (row: CaseRow, message: string) => void }) {
  const { session, online } = useAuth()
  const [open, setOpen] = useState(false)
  const [animal, setAnimal] = useState<AnimalType>('cattle')
  const [symptoms, setSymptoms] = useState('')
  const [severity, setSeverity] = useState<Severity>('medium')
  const [count, setCount] = useState('1')
  const [photos, setPhotos] = useState<Picked[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick(files: FileList | null) {
    setError('')
    try {
      const added = await Promise.all(Array.from(files ?? [], async (f) => {
        const file = await toJpeg(f)
        return { file, url: URL.createObjectURL(file) }
      }))
      setPhotos((current) => [...current, ...added])
    } catch {
      setError('That file could not be read as a photo.')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const text = symptoms.trim()
    const title = text.slice(0, 80)
    const canSend = Boolean(session) && online
    try {
      const id = canSend
        ? await api.reportEmergency({ title, animal_type: animal, symptoms: text, description: text, affected_count: Number(count) || 1, severity, images: photos.map((p) => p.file) })
        : Date.now() % 100000
      onSent(
        { id, title, animal, symptoms: text, severity, status: 'pending', verified: null, reportedAt: new Date(), images: photos.map((p) => p.url) },
        canSend ? `Sent to the vets as case #${id}.` : 'Saved on this screen only. It has not been sent to a vet.',
      )
      setSymptoms('')
      setPhotos([])
      setOpen(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The report was not sent. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        <Camera size={20} aria-hidden />Report a sick animal
      </button>
    )
  }

  return (
    <form className="f-form" onSubmit={submit}>
      <label>
        What is wrong?
        <textarea required rows={3} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="For example: fever, not eating, blisters in the mouth" />
      </label>
      <div className="f-form-row">
        <label>
          Animal
          <select value={animal} onChange={(e) => setAnimal(e.target.value as AnimalType)}>
            <option value="cattle">Cattle</option><option value="goat">Goat</option><option value="poultry">Poultry</option><option value="pig">Pig</option>
          </select>
        </label>
        <label>
          How serious?
          <select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
          </select>
        </label>
        <label>
          How many?
          <input type="number" min="1" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
      </div>
      <label className="btn f-file">
        <Camera size={20} aria-hidden />Add photos
        <input type="file" accept="image/*" multiple onChange={(e) => { void pick(e.target.files); e.target.value = '' }} />
      </label>
      {photos.length > 0 && (
        <ul className="f-shots">
          {photos.map((p) => (
            <li key={p.url}>
              <img src={p.url} alt="Photo to send" />
              <button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((x) => x !== p))}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="f-form-row">
        <button className="btn btn-primary" disabled={busy}><Send size={18} aria-hidden />{busy ? 'Sending…' : 'Send report'}</button>
        <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  )
}
