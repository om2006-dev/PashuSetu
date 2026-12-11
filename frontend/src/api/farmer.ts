// What GET /farmer/dashboard gives its template: profile, incidents, vaccinations,
// messages and tips. The route returns HTML, not JSON, so the records below are SAMPLE
// data in the backend's field names. TIPS is the real text from data.py.
import { sampleCases, type CaseRow } from './livestock'
import type { AnimalType, MessageType } from './types'

const DAY = 86_400_000
const inDays = (n: number) => new Date(Date.now() + n * DAY)

export interface FarmProfile {
  farm_name: string
  village: string
  taluka: string
  district: string
  farm_size: number
  livestock_type: AnimalType | 'mixed'
  animal_count: number
  is_biosecure: boolean
}

export interface Vaccination {
  id: number
  vaccine_name: string
  animal_type: string
  date_given: Date
  next_due_date: Date | null
}

export interface FarmMessage {
  id: number
  title: string
  content: string
  message_type: MessageType
  created_at: Date
}

export const profile: FarmProfile = {
  farm_name: 'Mahadevappa Dairy Farm',
  village: 'Bilikere',
  taluka: 'Hunsur',
  district: 'Mysuru',
  farm_size: 3.5,
  livestock_type: 'cattle',
  animal_count: 7,
  is_biosecure: false,
}

export const myCases: CaseRow[] = [
  ...sampleCases.filter((c) => c.village === profile.village),
  { id: 2201, title: 'Off feed for two days', animal: 'cattle', symptoms: 'Not eating, dull', severity: 'low', status: 'resolved', verified: true, reportedAt: inDays(-34), village: profile.village, vet: 'Dr. K. Shwetha' },
]

export const vaccinations: Vaccination[] = [
  { id: 1, vaccine_name: 'Foot-and-mouth disease', animal_type: 'cattle', date_given: inDays(-196), next_due_date: inDays(-12) },
  { id: 2, vaccine_name: 'Lumpy skin disease', animal_type: 'cattle', date_given: inDays(-351), next_due_date: inDays(14) },
  { id: 3, vaccine_name: 'Haemorrhagic septicaemia', animal_type: 'cattle', date_given: inDays(-120), next_due_date: inDays(245) },
]

export const messages: FarmMessage[] = [
  { id: 1, title: 'FMD cases in Hunsur taluk', content: 'Do not move cattle to or from the weekly market until further notice.', message_type: 'emergency', created_at: inDays(0) },
  { id: 2, title: 'Visit for your calf', content: 'I will come tomorrow morning. Keep the calf apart from the others.', message_type: 'general', created_at: inDays(-1) },
  { id: 3, title: 'Vaccination camp', content: 'A cattle vaccination camp is planned at the Bilikere veterinary centre this month.', message_type: 'alert', created_at: inDays(-6) },
]

export const TIPS = [
  { title_en: 'Foot Baths at Entry Points', title_kn: 'ಪ್ರವೇಶ ದ್ವಾರದಲ್ಲಿ ಪಾದ ಸ್ನಾನ', desc_en: 'Keep disinfectant foot baths at all entry points to your farm. Change the solution daily.', desc_kn: 'ನಿಮ್ಮ ಫಾರ್ಮ್‌ನ ಎಲ್ಲಾ ಪ್ರವೇಶ ದ್ವಾರಗಳಲ್ಲಿ ನಿರ್ಜೀವಕಾರಕ ಪಾದ ಸ್ನಾನ ಇಟ್ಟಿರಿ. ದಿನನಿತ್ಯ ದ್ರಾವಣ ಬದಲಾಯಿಸಿ.' },
  { title_en: 'Quarantine New Animals', title_kn: 'ಹೊಸ ಪ್ರಾಣಿಗಳನ್ನು ಪ್ರತ್ಯೇಕಿಸಿ', desc_en: 'Keep newly purchased animals separate for 14-21 days before introducing them to your herd.', desc_kn: 'ನಿಮ್ಮ ಹಿಂಡಿಗೆ ಸೇರಿಸುವ ಮೊದಲು ಹೊತಖರಿದಿಸಿದ ಪ್ರಾಣಿಗಳನ್ನು 14-21 ದಿನಗಳ ಕಾಲ ಪ್ರತ್ಯೇಕವಾಗಿ ಇಟ್ಟಿರಿ.' },
  { title_en: 'Regular Disinfection', title_kn: 'ನಿಯಮಿತ ನಿರ್ಜೀವಕರಣ', desc_en: 'Clean and disinfect sheds, equipment, and vehicles regularly using approved disinfectants.', desc_kn: 'ಅನುಮೋದಿತ ನಿರ್ಜೀವಕಾರಕಗಳನ್ನು ಬಳಸಿ ಕಟ್ಟಡಗಳು, ಉಪಕರಣಗಳು ಮತ್ತು ವಾಹನಗಳನ್ನು ನಿಯಮಿತವಾಗಿ ಸ್ವಚ್ಛಗೊಳಿಸಿ.' },
  { title_en: 'Control Visitors', title_kn: 'ಭೇಟಿದಾರರನ್ನು ನಿಯಂತ್ರಿಸಿ', desc_en: 'Maintain a visitor log. Restrict unnecessary visitors and ensure they use protective gear.', desc_kn: 'ಭೇಟಿದಾರರ ನೋಂದಣಿ ಇಟ್ಟಿರಿ. ಅನಗತ್ಯ ಭೇಟಿದಾರರನ್ನು ನಿರ್ಬಂಧಿಸಿ ಮತ್ತು ರಕ್ಷಣಾ ಪರಿಕರಗಳನ್ನು ಬಳಸಲು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.' },
  { title_en: 'Proper Waste Disposal', title_kn: 'ಸರಿಯಾದ ತ್ಯಾಜ್ಯ ವಿಲೇವಾರಿ', desc_en: 'Dispose dead animals and waste properly by deep burial or incineration. Never throw in open areas.', desc_kn: 'ಸತ್ತ ಪ್ರಾಣಿಗಳನ್ನು ಮತ್ತು ತ್ಯಾಜ್ಯವನ್ನು ಆಳವಾದ ಹೂಳುವಿಕೆ ಅಥವಾ ದಹನದ ಮೂಲಕ ಸರಿಯಾಗಿ ವಿಲೇವಾರಿ ಮಾಡಿ. ಎಂದಿಗೂ ತೆರೆದ ಪ್ರದೇಶಗಳಲ್ಲಿ ಎಸೆಯಬೇಡಿ.' },
  { title_en: 'Vaccination Schedule', title_kn: 'ಲಸಿಕೆ ಕಾರ್ಯಕ್ರಮ', desc_en: 'Follow the vaccination calendar strictly. Maintain records of all vaccinations given to your animals.', desc_kn: 'ಲಸಿಕೆ ಕ್ಯಾಲೆಂಡರ್‌ನ್ನು ಕಟ್ಟುನಿಟ್ಟಾಗಿ ಪಾಲಿಸಿ. ನಿಮ್ಮ ಪ್ರಾಣಿಗಳಿಗೆ ನೀಡಿದ ಎಲ್ಲಾ ಲಸಿಕೆಗಳ ದಾಖಲೆಯನ್ನು ಇಟ್ಟಿರಿ.' },
]
