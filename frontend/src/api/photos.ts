import { useSyncExternalStore } from 'react'

/** Phone photos can be large or HEIC/WebP; the backend takes only png, jpg, jpeg and gif. */
export async function toJpeg(file: File, maxEdge = 1600): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!blob) throw new Error('This photo could not be read.')
  // The server names files by the second plus this name, so it has to be unique.
  return new File([blob], `photo-${Math.random().toString(36).slice(2, 10)}.jpg`, { type: 'image/jpeg' })
}

// Animal photos stay on this device: the backend has no animal records to attach them to.
const KEY = 'kbn.animal-photos'
const listeners = new Set<() => void>()

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}
let photos = read()

function save(next: Record<string, string>) {
  photos = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked: the photo lasts until reload */
  }
  listeners.forEach((notify) => notify())
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}

export const useAnimalPhoto = (tag: string): string | undefined => useSyncExternalStore(subscribe, () => photos[tag])

export async function setAnimalPhoto(tag: string, file: File) {
  const jpeg = await toJpeg(file, 800)
  const url = await new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(jpeg)
  })
  save({ ...photos, [tag]: url })
}

export function removeAnimalPhoto(tag: string) {
  const { [tag]: _removed, ...rest } = photos
  save(rest)
}
