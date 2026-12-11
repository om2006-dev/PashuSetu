// Mirrors ../../api-contract.md sections 2 and 3. If they disagree, the backend code wins.

export type Role = 'farmer' | 'vet' | 'district_head' | 'state_head'
export type Language = 'en' | 'kn'
export type AnimalType = 'poultry' | 'pig' | 'cattle' | 'goat'
export type Severity = 'low' | 'medium' | 'high' | 'critical'
export type Status = 'pending' | 'assigned' | 'in_progress' | 'resolved'
export type RiskLevel = 'green' | 'yellow' | 'red'
export type MessageType = 'general' | 'alert' | 'emergency'
export type Rating = 'correct' | 'partially_correct' | 'incorrect'
export type VetAction = 'verify' | 'reject' | 'edit' | 'save_changes'

export interface IncidentDraft {
  animal_type: AnimalType
  issue_title: string
  symptoms: string
  description: string
  severity: Severity
  confidence: number
  needs_vet_visit: boolean
}

export interface RagResult {
  gemma_output: {
    animal: AnimalType
    visible_abnormalities: string
    possible_concern: string
    urgency: Severity
    confidence: number
    requires_vet_review: boolean
    farmer_action: string
  }
  incident: IncidentDraft
  retrieved_context: { source: string; title: string; content: string; confidence: number }[]
  farmer_response: { observed: string; recommended: string[]; disclaimer: string }
  vet_summary: {
    possible_concern: string
    immediate_precautions: string
    isolation_recommendation: string
    vet_advisory: string
    requires_vet_visit: boolean
  }
  district_alert: { create_outbreak: boolean; risk_level: RiskLevel; recommendation: string }
}

export interface EditedFields {
  title?: string
  severity?: Severity
  symptoms?: string
  diagnosis?: string
  recommended_action?: string
}

export interface VetCorrection {
  original_ai_response: RagResult | Record<string, never>
  ai_assessment_rating: Rating
  vet_corrected_fields: EditedFields
  vet_notes: string | null
  verified_at: string
  vet_username: string
  verification_status: 'verified' | 'rejected'
}

export interface VetIncident {
  id: number
  title: string
  animal_type: AnimalType | null
  symptoms: string | null
  severity: Severity
  status: Status
  vet_verified: boolean | null
  created_at: string
  images: string[]
  rag_data: RagResult | null
  vet_correction: VetCorrection | null
}

export interface VetVerifyRequest {
  incident_id: number
  action: VetAction
  ai_assessment_rating?: Rating
  vet_notes?: string
  edited_fields?: EditedFields
}

export interface VetVerifyResponse {
  success: true
  message: string
  incident_status: 'resolved'
  vet_verified: boolean
  district_alert_triggered: boolean
  farmer_notified: true
}

export interface OutbreakEvent {
  incident_id: number
  district: string
  village: string
  taluka: string
  animal_type: AnimalType | null
  symptoms: string | null
  severity: 'medium' | 'high' | 'critical'
  risk_level: 'yellow' | 'red'
  status: Status
  vet_verified: boolean | null
  map_marker: { lat: number; lng: number }
}

export interface DistrictDashboard {
  district_id: number
  district_name: string
  risk_level: RiskLevel
  vaccination_coverage: number
  total_incidents: number
  active_outbreaks: number
  outbreak_events: OutbreakEvent[]
}

/** `incidents` is random mock data on the server: never chart it. */
export interface DistrictStats {
  months: string[]
  incidents: number[]
  vaccination_coverage: number
  total_farms: number
  active_cases: number
}

export interface HeatmapPoint {
  district: string
  lat: number
  lng: number
  risk: RiskLevel
  cases: number
}

export interface StateDashboard {
  total_districts: number
  total_incidents: number
  total_verified: number
  red_zones_count: number
  red_zone_districts: string[]
  yellow_zones_count: number
  yellow_zone_districts: string[]
  disease_trends: Record<string, number>
  heatmap_points: HeatmapPoint[]
}

export interface Insight {
  title: string
  content: string
}

export interface Notification {
  id: number
  recipient_id: number | null
  recipient_role: Role | null
  title: string
  message: string
  report_id: number | null
  is_read: boolean
  created_at: string | null
}

export interface AnalyzeImageResponse {
  success: true
  gemma_output: Partial<{
    animal: string
    visible_abnormalities: string[] | string
    possible_concern: string
    urgency: string
    confidence: number
    requires_vet_review: boolean
    farmer_action: string
  }>
  analysis: IncidentDraft
  rag_response: RagResult
}

export interface SignupRequest {
  username: string
  email: string
  password: string
  role: 'farmer' | 'vet'
  phone?: string
  language?: Language
  district_id?: number
  farm_name?: string
  village?: string
  taluka?: string
  farm_size?: number
  livestock_type?: AnimalType | 'mixed'
  animal_count?: number
  latitude?: number
  longitude?: number
  registration_number?: string
  qualification?: string
  specialization?: 'Poultry' | 'Swine' | 'Cattle' | 'Mixed Practice'
}

export interface EmergencyReport {
  title: string
  animal_type: AnimalType
  symptoms: string
  description: string
  affected_count: number
  severity: Severity
  images?: File[]
}

export interface AlertForm {
  title: string
  content: string
  /** "all" is deliberately absent: the server delivers it to nobody (contract 3.4). */
  recipient_role: 'farmer' | 'vet' | 'district_head'
  message_type: MessageType
  district_id?: number
}
