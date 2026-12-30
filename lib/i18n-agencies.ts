import { CATEGORY_LABELS, type AgencyCategory, type AgencyLevel } from './government-agencies'
import type { Message } from './i18n'
const levels: Record<AgencyLevel, Message> = {
 federal:{en:'Federal',ne:'संघीय'}, provincial:{en:'Provincial',ne:'प्रदेश'}, district:{en:'District',ne:'जिल्ला'}, palika:{en:'Local Unit',ne:'स्थानीय तह'}
}
const categoryNe: Record<AgencyCategory,string> = {
 ministry:'मन्त्रालय र केन्द्रीय कार्यपालिका', constitutional:'संवैधानिक निकाय', administration:'प्रशासन र सार्वजनिक सेवा', security:'कानुन कार्यान्वयन र सुरक्षा', judiciary:'अदालत र न्यायपालिका', revenue:'कर, भन्सार र मालपोत', health:'स्वास्थ्य तथा चिकित्सा सेवा', infrastructure:'पूर्वाधार तथा यातायात', local_government:'स्थानीय सरकार र पालिका', utility:'सार्वजनिक उपयोगिता र ऊर्जा'
}
const quick: Record<string,string> = { DAO:'जिल्ला प्रशासन', 'Police 100':'प्रहरी १००', Malpot:'मालपोत', Courts:'अदालत', Passport:'राहदानी', 'Tax & PAN':'कर र PAN', Hospitals:'अस्पताल' }
export const agencyLevelMessage = (level:AgencyLevel):Message=>levels[level]??{en:level,ne:level}
export const agencyCategoryMessage = (category:AgencyCategory):Message=>({en:CATEGORY_LABELS[category]??category,ne:categoryNe[category]??CATEGORY_LABELS[category]??category})
export const tierName = (key:AgencyLevel|'all', label:string):Message=>({en:label,ne:key==='all'?'सबै':levels[key].ne})
export const agencyQuickMessage = (label:string):Message=>({en:label,ne:quick[label]??label})
