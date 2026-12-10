// Council of Ministers of Nepal, as published by the Office of the Prime
// Minister and Council of Ministers (opmcm.gov.np). The roster was verified
// against the council list citing the OPMCM ministers page on 9 December 2026
// (list last edited 27 November 2026). Refresh from the source below before
// republishing any change; do not carry names over from memory or news posts.
//
// leaderId joins each minister to their record in the leadership directory
// (lib/leadership.ts), which supplies the photo, constituency and party shown
// on /nepal. Joins were verified by the Devanagari name plus constituency in
// December 2026. Two traps worth knowing: Sudan Gurung is recorded in the
// Election Commission feed as सुधन गुरुङ (Gorkha 1), and Deepak Kumar Sah is
// the Sunsari 4 MP, not the Mahottari 2 MP of the same name (his minister
// article records Sunsari 4). Mahabir Pun sits as an Independent.

export type CabinetMember = {
  name: string
  portfolio: string
  ministry: string
  tookOffice: string
  leaderId: string
}

export const CABINET_SOURCE = 'https://opmcm.gov.np/pages/ministers-pages-23/'
export const CABINET_AS_OF = '9 December 2026'

export const PRIME_MINISTER: CabinetMember & { alsoHolds?: string } = {
  name: 'Balendra Shah',
  portfolio: 'Prime Minister',
  ministry: 'Office of the Prime Minister and Council of Ministers',
  tookOffice: '27 March 2026',
  alsoHolds: 'Minister of Defence',
  leaderId: 'hor-2082-4-5',
}

export const MINISTERS: CabinetMember[] = [
  { name: 'Dr. Swarnim Wagle', portfolio: 'Minister of Finance', ministry: 'Ministry of Finance', tookOffice: '27 March 2026', leaderId: 'hor-2082-40-1' },
  { name: 'Sobita Gautam', portfolio: 'Minister of Law, Justice and Parliamentary Affairs', ministry: 'Ministry of Law, Justice and Parliamentary Affairs', tookOffice: '27 March 2026', leaderId: 'hor-2082-35-3' },
  { name: 'Shishir Khanal', portfolio: 'Minister of Foreign Affairs', ministry: 'Ministry of Foreign Affairs', tookOffice: '27 March 2026', leaderId: 'hor-2082-26-6' },
  { name: 'Biraj Bhakta Shrestha', portfolio: 'Minister of Energy, Water Resources and Irrigation', ministry: 'Ministry of Energy, Water Resources and Irrigation', tookOffice: '27 March 2026', leaderId: 'hor-2082-26-8' },
  { name: 'Sudan Gurung', portfolio: 'Minister of Home Affairs', ministry: 'Ministry of Home Affairs', tookOffice: '9 June 2026', leaderId: 'hor-2082-36-1' },
  { name: 'Sunil Lamsal', portfolio: 'Minister of Infrastructure Development', ministry: 'Ministry of Infrastructure Development', tookOffice: '27 March 2026', leaderId: 'hor-2082-46-1' },
  { name: 'Mahabir Pun', portfolio: 'Minister of Science, Technology and Innovation', ministry: 'Ministry of Science, Technology and Innovation', tookOffice: '9 June 2026', leaderId: 'hor-2082-49-1' },
  { name: 'Sita Badi', portfolio: 'Minister of Women, Children, Gender and Sexual Minorities and Social Security', ministry: 'Ministry of Women, Children, Gender and Sexual Minorities and Social Security', tookOffice: '27 March 2026', leaderId: 'pr-2082-3940' },
  { name: 'Pratibha Rawal', portfolio: 'Minister of Land Management, Cooperatives, Federal Affairs and General Administration', ministry: 'Ministry of Land Management, Cooperatives, Federal Affairs and General Administration', tookOffice: '27 March 2026', leaderId: 'pr-2082-3977' },
  { name: 'Nisha Mehta', portfolio: 'Minister of Health and Food Safety', ministry: 'Ministry of Health and Food Safety', tookOffice: '27 March 2026', leaderId: 'pr-2082-3811' },
  { name: 'Sasmit Pokharel', portfolio: 'Minister of Education and Sports', ministry: 'Ministry of Education and Sports', tookOffice: '27 March 2026', leaderId: 'hor-2082-26-5' },
  { name: 'Khadak Raj Paudel', portfolio: 'Minister of Culture, Tourism and Civil Aviation', ministry: 'Ministry of Culture, Tourism and Civil Aviation', tookOffice: '27 March 2026', leaderId: 'hor-2082-39-1' },
  { name: 'Dr. Bikram Timilsina', portfolio: 'Minister of Information and Communication', ministry: 'Ministry of Information and Communication', tookOffice: '27 March 2026', leaderId: 'hor-2082-25-1' },
  { name: 'Geeta Chaudhary', portfolio: 'Minister of Agriculture, Forests and Environment', ministry: 'Ministry of Agriculture, Forests and Environment', tookOffice: '27 March 2026', leaderId: 'pr-2082-3766' },
  { name: 'Deepak Kumar Sah', portfolio: 'Minister of Industry, Commerce and Supplies', ministry: 'Ministry of Industry, Commerce and Supplies', tookOffice: '10 September 2026', leaderId: 'hor-2082-10-4' },
  { name: 'Ramjee Yadav', portfolio: 'Minister of Youth, Labour and Employment', ministry: 'Ministry of Youth, Labour and Employment', tookOffice: '10 April 2026', leaderId: 'hor-2082-15-2' },
]
