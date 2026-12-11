// SAMPLE livestock registry. The backend has no endpoint for animals, vitals, taluk
// zones, weather or care tasks, so every record in this file is made up for the demo.
import type { AnimalType, HeatmapPoint, RiskLevel, Severity, Status } from './types'

export type Health = 'critical' | 'quarantine' | 'watch' | 'healthy'

export interface Animal {
  tag: string
  name: string
  breed: string
  sex: 'Cow' | 'Bull' | 'Bullock' | 'Heifer' | 'Calf'
  age: string
  tempF: number
  heartRate: number
  rumination: number
  health: Health
  symptoms: string[]
  suspect: string | null
  vaccinated: string | null
  village: string
  taluk: string
  owner: string
  lat: number
  lng: number
  checked: Date
}

export interface Taluk {
  name: string
  village: string
  lat: number
  lng: number
  radiusKm: number
  risk: RiskLevel
  suspect: string
  active: number
  total: number
  vaccinatedPct: number
  weekly: number[]
}

export interface CareTask {
  id: string
  time: string
  text: string
  tag?: string
  done: boolean
}

export interface CaseRow {
  id: number
  title: string
  animal: AnimalType | null
  symptoms: string
  severity: Severity
  status: Status
  verified: boolean | null
  reportedAt: Date | null
  taluk?: string
  village?: string
  tag?: string
  breed?: string
  tempF?: number
  vet?: string
  advice?: string
  /** Photos the farmer attached to the report. */
  images?: string[]
}

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000)

export const FEVER_F = 103

export const herd: Animal[] = [
  { tag: 'KA-MYS-4092', name: 'Gowri', breed: 'HF cross', sex: 'Cow', age: '5 y', tempF: 105.2, heartRate: 88, rumination: 18, health: 'critical', symptoms: ['Mouth vesicles', 'Drooling', 'Lameness'], suspect: 'Foot-and-mouth disease', vaccinated: null, village: 'Bilikere', taluk: 'Hunsur', owner: 'Mahadevappa', lat: 12.356, lng: 76.472, checked: ago(2) },
  { tag: 'KA-MYS-4117', name: 'Basava', breed: 'Hallikar', sex: 'Bullock', age: '6 y', tempF: 103.8, heartRate: 79, rumination: 31, health: 'quarantine', symptoms: ['Fever', 'Hoof lesions'], suspect: 'Foot-and-mouth disease', vaccinated: '14 May 2026', village: 'Bilikere', taluk: 'Hunsur', owner: 'Mahadevappa', lat: 12.361, lng: 76.481, checked: ago(3) },
  { tag: 'KA-MYS-3870', name: 'Lakshmi', breed: 'Jersey cross', sex: 'Calf', age: '8 m', tempF: 104.1, heartRate: 96, rumination: 22, health: 'quarantine', symptoms: ['Skin nodules', 'Nasal discharge'], suspect: 'Lumpy skin disease', vaccinated: null, village: 'Hullahalli', taluk: 'Nanjangud', owner: 'Puttamma', lat: 12.101, lng: 76.553, checked: ago(5) },
  { tag: 'KA-MYS-4230', name: 'Nandi', breed: 'Khillar', sex: 'Bullock', age: '4 y', tempF: 102.9, heartRate: 71, rumination: 38, health: 'watch', symptoms: ['Off feed'], suspect: null, vaccinated: '02 Oct 2026', village: 'Bannur', taluk: 'T. Narasipura', owner: 'Shivanna', lat: 12.332, lng: 76.861, checked: ago(9) },
  { tag: 'KA-MYS-3951', name: 'Kaveri', breed: 'Amrit Mahal', sex: 'Cow', age: '7 y', tempF: 101.4, heartRate: 62, rumination: 52, health: 'healthy', symptoms: [], suspect: null, vaccinated: '02 Oct 2026', village: 'Bettadapura', taluk: 'Periyapatna', owner: 'Ningegowda', lat: 12.452, lng: 76.101, checked: ago(22) },
  { tag: 'KA-MYS-4008', name: 'Tunga', breed: 'Deoni', sex: 'Heifer', age: '2 y', tempF: 101.7, heartRate: 68, rumination: 49, health: 'healthy', symptoms: [], suspect: null, vaccinated: '28 Sep 2026', village: 'Saligrama', taluk: 'K.R. Nagar', owner: 'Yashodamma', lat: 12.561, lng: 76.262, checked: ago(26) },
  { tag: 'KA-MYS-4155', name: 'Ganga', breed: 'Malnad Gidda', sex: 'Cow', age: '5 y', tempF: 103.2, heartRate: 76, rumination: 34, health: 'watch', symptoms: ['Swollen udder', 'Low yield'], suspect: 'Mastitis', vaccinated: '14 May 2026', village: 'Sargur', taluk: 'H.D. Kote', owner: 'Chikkamma', lat: 12.003, lng: 76.403, checked: ago(7) },
]

export const taluks: Taluk[] = [
  { name: 'Hunsur', village: 'Bilikere', lat: 12.356, lng: 76.476, radiusKm: 4.5, risk: 'red', suspect: 'Foot-and-mouth disease', active: 14, total: 31, vaccinatedPct: 61, weekly: [1, 0, 2, 3, 5, 8, 11, 14] },
  { name: 'Nanjangud', village: 'Hullahalli', lat: 12.101, lng: 76.553, radiusKm: 3.5, risk: 'yellow', suspect: 'Lumpy skin disease', active: 6, total: 19, vaccinatedPct: 74, weekly: [2, 2, 3, 2, 4, 5, 5, 6] },
  { name: 'H.D. Kote', village: 'Sargur', lat: 12.003, lng: 76.403, radiusKm: 3, risk: 'yellow', suspect: 'Mastitis cluster', active: 4, total: 12, vaccinatedPct: 69, weekly: [3, 3, 2, 4, 3, 3, 4, 4] },
  { name: 'T. Narasipura', village: 'Bannur', lat: 12.332, lng: 76.861, radiusKm: 2.5, risk: 'green', suspect: 'Routine reports', active: 1, total: 9, vaccinatedPct: 88, weekly: [4, 3, 3, 2, 2, 1, 1, 1] },
  { name: 'Periyapatna', village: 'Bettadapura', lat: 12.452, lng: 76.101, radiusKm: 2.5, risk: 'green', suspect: 'Routine reports', active: 0, total: 7, vaccinatedPct: 91, weekly: [2, 1, 2, 1, 0, 1, 0, 0] },
  { name: 'K.R. Nagar', village: 'Saligrama', lat: 12.561, lng: 76.262, radiusKm: 2.5, risk: 'green', suspect: 'Routine reports', active: 1, total: 8, vaccinatedPct: 86, weekly: [1, 2, 1, 1, 2, 1, 1, 1] },
]

export const sampleCases: CaseRow[] = [
  { id: 2318, title: 'Blisters and drooling, two animals', animal: 'cattle', symptoms: 'Mouth vesicles, drooling, lameness', severity: 'critical', status: 'pending', verified: null, reportedAt: ago(2), taluk: 'Hunsur', village: 'Bilikere', tag: 'KA-MYS-4092', breed: 'HF cross', tempF: 105.2, advice: 'Isolate from the herd and stop animal movement from the shed until a vet has seen them.' },
  { id: 2317, title: 'Skin nodules on calf', animal: 'cattle', symptoms: 'Skin nodules, nasal discharge', severity: 'high', status: 'assigned', verified: null, reportedAt: ago(5), taluk: 'Nanjangud', village: 'Hullahalli', tag: 'KA-MYS-3870', breed: 'Jersey cross', tempF: 104.1, vet: 'Dr. K. Shwetha', advice: 'Keep the calf apart and control flies and ticks around the shed.' },
  { id: 2315, title: 'Fever with hoof lesions', animal: 'cattle', symptoms: 'Fever, hoof lesions', severity: 'high', status: 'in_progress', verified: null, reportedAt: ago(11), taluk: 'Hunsur', village: 'Bilikere', tag: 'KA-MYS-4117', breed: 'Hallikar', tempF: 103.8, vet: 'Dr. R. Prakash' },
  { id: 2311, title: 'Swollen udder, milk drop', animal: 'cattle', symptoms: 'Swollen udder, low yield', severity: 'medium', status: 'assigned', verified: null, reportedAt: ago(30), taluk: 'H.D. Kote', village: 'Sargur', tag: 'KA-MYS-4155', breed: 'Malnad Gidda', tempF: 103.2, vet: 'Dr. K. Shwetha' },
  { id: 2308, title: 'Bullock off feed', animal: 'cattle', symptoms: 'Loss of appetite', severity: 'low', status: 'pending', verified: null, reportedAt: ago(41), taluk: 'T. Narasipura', village: 'Bannur', tag: 'KA-MYS-4230', breed: 'Khillar', tempF: 102.9 },
  { id: 2297, title: 'Lameness after ploughing', animal: 'cattle', symptoms: 'Lameness', severity: 'low', status: 'resolved', verified: true, reportedAt: ago(96), taluk: 'K.R. Nagar', village: 'Saligrama', tag: 'KA-MYS-4008', breed: 'Deoni', tempF: 101.7, vet: 'Dr. R. Prakash' },
]

export const careTasks: CareTask[] = [
  { id: 't1', time: '06:30', text: 'Record morning temperature of isolated animals', tag: 'KA-MYS-4092', done: true },
  { id: 't2', time: '07:00', text: 'Refill the footbath at the shed entrance', done: true },
  { id: 't3', time: '09:30', text: 'Keep the calf in the separate shed, away from the herd', tag: 'KA-MYS-3870', done: false },
  { id: 't4', time: '11:00', text: 'Vet visit: Dr. R. Prakash, hoof examination', tag: 'KA-MYS-4117', done: false },
  { id: 't5', time: '17:00', text: 'Disinfect water troughs and feeding area', done: false },
]

export const weather = { place: 'Hunsur, Mysuru', tempC: 24, sky: 'Partly cloudy', humidity: 68, windKmh: 9, rainMm: 2.4 }

export const sampleDistricts: HeatmapPoint[] = [
  { district: 'Mysuru', lat: 12.2958, lng: 76.6394, risk: 'red', cases: 86 },
  { district: 'Belagavi', lat: 15.8497, lng: 74.4977, risk: 'red', cases: 54 },
  { district: 'Tumakuru', lat: 13.3379, lng: 77.1173, risk: 'yellow', cases: 37 },
  { district: 'Hassan', lat: 13.0072, lng: 76.096, risk: 'yellow', cases: 29 },
  { district: 'Ballari', lat: 15.1394, lng: 76.9214, risk: 'yellow', cases: 21 },
  { district: 'Mandya', lat: 12.5218, lng: 76.8951, risk: 'green', cases: 12 },
  { district: 'Shivamogga', lat: 13.9299, lng: 75.5681, risk: 'green', cases: 8 },
  { district: 'Dharwad', lat: 15.4589, lng: 75.0078, risk: 'green', cases: 6 },
]

/** New reports per week, last 12 weeks. */
export const sampleTrend = [9, 12, 10, 14, 11, 13, 17, 15, 19, 24, 22, 28]
