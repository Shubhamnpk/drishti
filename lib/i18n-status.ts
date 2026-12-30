import type { Message } from './i18n'

const statuses: Record<string, Message> = {
  'All': {en:'All', ne:'सबै'}, 'On track':{en:'On track',ne:'लक्ष्यअनुसार'}, 'At risk':{en:'At risk',ne:'जोखिममा'},
  'Delayed':{en:'Delayed',ne:'ढिलाइ भएको'}, 'Completed':{en:'Completed',ne:'सम्पन्न'}, 'Done':{en:'Done',ne:'सम्पन्न'},
  'Operating':{en:'Operating',ne:'सञ्चालनमा'}, 'Active':{en:'Active',ne:'सक्रिय'}, 'Closed':{en:'Closed',ne:'बन्द'},
  'Blocked':{en:'Blocked',ne:'अवरुद्ध'}, 'Unknown':{en:'Unknown',ne:'अज्ञात'}, 'Pending':{en:'Pending',ne:'बाँकी'},
  'Not reported':{en:'Not reported',ne:'प्रतिवेदन उपलब्ध छैन'},
}
export const statusMessage = (value:string):Message=>statuses[value]??{en:value,ne:value}
