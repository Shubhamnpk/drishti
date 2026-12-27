import type { InstitutionSlug } from './institution-organograms'

type Rank = readonly [english: string, nepali: string, abbreviation?: string]
type RankGroup = { title: string; ranks: readonly Rank[] }
type RankLadder = {
  groups: readonly RankGroup[]
  note?: string
  sources: readonly { title: string; href: string }[]
}

export const INSTITUTION_RANKS: Record<InstitutionSlug, RankLadder> = {
  'nepal-police': {
    groups: [
      {
        title: 'Gazetted officers',
        ranks: [
          ['Inspector General of Police', 'प्रहरी महानिरीक्षक', 'IGP'],
          ['Additional Inspector General of Police', 'प्रहरी अतिरिक्त महानिरीक्षक', 'AIG'],
          ['Deputy Inspector General of Police', 'प्रहरी नायव महानिरीक्षक', 'DIG'],
          ['Senior Superintendent of Police', 'प्रहरी वरिष्ठ उपरीक्षक', 'SSP'],
          ['Superintendent of Police', 'प्रहरी उपरीक्षक', 'SP'],
          ['Deputy Superintendent of Police', 'प्रहरी नायव उपरीक्षक', 'DSP'],
          ['Police Inspector', 'प्रहरी निरीक्षक'],
        ],
      },
      {
        title: 'Non-gazetted officers',
        ranks: [
          ['Senior Sub-Inspector', 'प्रहरी वरिष्ठ नायव निरीक्षक', 'SSI'],
          ['Sub-Inspector', 'प्रहरी नायव निरीक्षक', 'SI'],
          ['Assistant Sub-Inspector', 'प्रहरी सहायक निरीक्षक', 'ASI'],
        ],
      },
      {
        title: 'Constabulary',
        ranks: [
          ['Senior Head Constable', 'प्रहरी वरिष्ठ हवल्दार'],
          ['Head Constable', 'प्रहरी हवल्दार'],
          ['Assistant Head Constable', 'प्रहरी सहायक हवल्दार'],
          ['Police Constable', 'प्रहरी जवान'],
        ],
      },
    ],
    sources: [
      { title: 'Nepal Police ranks and insignia', href: 'https://nepalpolice.gov.np/ne/about-us/police-ranks/' },
      { title: 'Police Regulations, Rule 4', href: 'https://www.nepalpolice.gov.np/media/filer_public/2f/05/2f052421-e448-43c2-aa17-b8b2a44079be/prhr-nymvl-2071.pdf#page=5' },
    ],
  },
  'nepal-army': {
    groups: [
      {
        title: 'General officers',
        ranks: [
          ['General', 'महारथी'],
          ['Lieutenant General', 'रथी'],
          ['Major General', 'उपरथी'],
          ['Brigadier General', 'सहायक रथी'],
        ],
      },
      {
        title: 'Field-grade officers',
        ranks: [
          ['Colonel', 'महासेनानी'],
          ['Lieutenant Colonel', 'प्रमुख सेनानी'],
          ['Major', 'सेनानी'],
        ],
      },
      {
        title: 'Company-grade officers',
        ranks: [
          ['Captain', 'सहसेनानी'],
          ['Lieutenant', 'उपसेनानी'],
          ['Second Lieutenant', 'सहायक सेनानी'],
        ],
      },
      {
        title: 'Warrant officers',
        ranks: [
          ['Chief Warrant Officer', 'प्रमुख सुवेदार'],
          ['Warrant Officer First Class', 'सुवेदार'],
          ['Warrant Officer Second Class', 'जमदार'],
        ],
      },
      {
        title: 'Non-commissioned officers and soldiers',
        ranks: [
          ['Sergeant', 'हुद्दा'],
          ['Corporal', 'अमल्दार'],
          ['Lance Corporal', 'प्यूठ'],
          ['Private', 'सिपाही'],
        ],
      },
    ],
    note: 'The Army Act also lists Followers as a support category. The service regulations show cadet, acting and honorary insignia alongside the substantive ranks.',
    sources: [
      { title: 'Army Act, Schedule 1', href: 'https://natlex.ilo.org/dyn/natlex2/natlex2/files/download/87475/NPL87475.pdf#page=91' },
      { title: 'Military Service Regulations insignia chart', href: 'https://repository.lawcommission.gov.np/np/wp-content/uploads/2021/03/%E0%A4%B8%E0%A5%88%E0%A4%A8%E0%A4%BF%E0%A4%95-%E0%A4%B8%E0%A5%87%E0%A4%B5%E0%A4%BE-%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%AE%E0%A4%BE%E0%A4%B5%E0%A4%B2%E0%A5%80-%E0%A5%A8%E0%A5%A6%E0%A5%AC%E0%A5%AF-1.pdf#page=97' },
    ],
  },
}
