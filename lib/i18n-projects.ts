import type { Message } from './i18n'
import { provinceNameNe } from './place-names-ne'

const categories: Record<string, Message> = {
  Hydropower:{en:'Hydropower',ne:'जलविद्युत्'}, Power:{en:'Power',ne:'विद्युत्'}, Highway:{en:'Highway',ne:'राजमार्ग'}, Airport:{en:'Airport',ne:'विमानस्थल'}, Irrigation:{en:'Irrigation',ne:'सिँचाइ'}, Water:{en:'Water',ne:'खानेपानी'}, Heritage:{en:'Heritage',ne:'सम्पदा'}, Sports:{en:'Sports',ne:'खेलकुद'}, Rail:{en:'Rail',ne:'रेलमार्ग'}, Conservation:{en:'Conservation',ne:'संरक्षण'},
}
const sorts: Record<string,Message> = {
  Newest:{en:'Latest first',ne:'नयाँ पहिले'}, 'Budget: high to low':{en:'Budget: high to low',ne:'बजेट: धेरैदेखि थोरै'}, 'Budget: low to high':{en:'Budget: low to high',ne:'बजेट: थोरैदेखि धेरै'}, 'Progress: high to low':{en:'Progress: high to low',ne:'प्रगति: धेरैदेखि थोरै'}, 'Progress: low to high':{en:'Progress: low to high',ne:'प्रगति: थोरैदेखि धेरै'}, 'Name A-Z':{en:'Name A-Z',ne:'नाम A-Z'},
}
const fallback = (value:string):Message=>({en:value,ne:value})
export { statusMessage } from './i18n-status'
export const categoryMessage = (value:string)=>categories[value]??fallback(value)
export const provinceMessage = (value:string):Message=>({en:value,ne:value === 'National' ? 'राष्ट्रिय' : provinceNameNe(value)??value})
export const sortMessage = (value:string)=>sorts[value]??fallback(value)
