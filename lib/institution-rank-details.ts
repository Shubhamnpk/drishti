import type { InstitutionSlug } from './institution-organograms'

type Connection = {
  title: string
  target: string
  kind: 'Appointment' | 'Example appointment' | 'Related branch'
  source?: string
  context?: string
}

export type RankDetail = {
  badge: string | null
  meaning: string
  connection: Connection
}

const policeLocal = {
  title: 'District and local police',
  target: 'local-offices',
  kind: 'Related branch',
  context: 'This rank is used across police offices. Individual postings vary by office.',
} as const
const armyHeadquarters = {
  title: 'Army Headquarters',
  target: 'headquarters',
  kind: 'Related branch',
  context: 'Headquarters is the chart’s reference point for staff appointments. A Colonel may serve in other parts of the Army.',
} as const
const armyDivisions = {
  title: 'Regional divisions',
  target: 'divisions',
  kind: 'Related branch',
  context: 'This rank appears among personnel in units within the Army. The chart groups those units at the division level.',
} as const
const policeOfficeHeads = 'https://bagmati.nepalpolice.gov.np/about-us/subordinates-office-heads/'
const valleyDistrict = 'https://ktmvalley.nepalpolice.gov.np/structure/police-range-kathmandu/'
const policeProvinceExample = 'https://sudurpashchim.nepalpolice.gov.np/news/3570/'

export const RANK_DETAILS: Record<InstitutionSlug, Record<string, RankDetail>> = {
  'nepal-police': {
    'Inspector General of Police': {
      badge: 'igp',
      meaning: 'The highest rank in Nepal Police. The Inspector General heads the national police organization.',
      connection: { title: 'Head of Nepal Police', target: 'leader', kind: 'Appointment', source: 'https://nepalpolice.gov.np/ne/about-us/about-igp/' },
    },
    'Additional Inspector General of Police': {
      badge: 'aig',
      meaning: 'The rank immediately below Inspector General. Nepal Police lists Additional Inspectors General as heads of its headquarters departments.',
      connection: { title: 'Head of a headquarters department', target: 'departments', kind: 'Example appointment', source: 'https://nepalpolice.gov.np/ne/structure/departments/' },
    },
    'Deputy Inspector General of Police': {
      badge: 'dig',
      meaning: 'A senior officer rank below AIG. The Sudurpashchim Province Police Office identifies its provincial chief as a DIG.',
      connection: { title: 'Provincial Police Chief', target: 'provinces', kind: 'Example appointment', source: policeProvinceExample },
    },
    'Senior Superintendent of Police': {
      badge: 'ssp',
      meaning: 'The rank above Superintendent. Bagmati Province Police documents an SSP heading its provincial training centre.',
      connection: { title: 'Provincial Police Training Centre chief', target: 'provinces', kind: 'Example appointment', source: policeOfficeHeads },
    },
    'Superintendent of Police': {
      badge: 'sp',
      meaning: 'A gazetted officer rank below SSP. An SP can head a district police office, as documented for Kailali.',
      connection: { title: 'District Police Office chief', target: 'local-offices', kind: 'Example appointment', source: policeProvinceExample },
    },
    'Deputy Superintendent of Police': {
      badge: 'dsp',
      meaning: 'A gazetted officer rank between Superintendent and Inspector. The Kathmandu District Police Range lists DSPs among its officers.',
      connection: { ...policeLocal, source: valleyDistrict },
    },
    'Police Inspector': {
      badge: 'inspector',
      meaning: 'The entry rank in the gazetted officer grades. The Kathmandu District Police Range lists Inspectors among its personnel.',
      connection: { ...policeLocal, source: valleyDistrict },
    },
    'Senior Sub-Inspector': {
      badge: 'ssi',
      meaning: 'The highest non-gazetted officer rank in this ladder, immediately below Inspector.',
      connection: policeLocal,
    },
    'Sub-Inspector': {
      badge: 'si',
      meaning: 'A non-gazetted officer rank between Senior Sub-Inspector and Assistant Sub-Inspector.',
      connection: policeLocal,
    },
    'Assistant Sub-Inspector': {
      badge: 'asi',
      meaning: 'The first non-gazetted officer rank above the constabulary grades.',
      connection: policeLocal,
    },
    'Senior Head Constable': {
      badge: 'shc',
      meaning: 'The most senior constabulary rank, immediately below Assistant Sub-Inspector.',
      connection: policeLocal,
    },
    'Head Constable': {
      badge: 'hc',
      meaning: 'A constabulary supervisory rank between Senior Head Constable and Assistant Head Constable.',
      connection: policeLocal,
    },
    'Assistant Head Constable': {
      badge: 'ahc',
      meaning: 'The first constabulary grade above Police Constable.',
      connection: policeLocal,
    },
    'Police Constable': {
      badge: 'constable',
      meaning: 'The entry rank in the constabulary. Constables are listed among the personnel of district police offices such as Kathmandu.',
      connection: { ...policeLocal, source: valleyDistrict },
    },
  },
  'nepal-army': {
    General: {
      badge: 'general',
      meaning: 'Maharathi is the rank held by the officer appointed Chief of Army Staff.',
      connection: { title: 'Chief of Army Staff', target: 'leader', kind: 'Appointment', source: 'https://natlex.ilo.org/dyn/natlex2/natlex2/files/download/87475/NPL87475.pdf#page=9' },
    },
    'Lieutenant General': {
      badge: 'lg',
      meaning: 'Rathi is the general-officer rank immediately below General. The Army has publicly identified a Lieutenant General serving as Vice Chief.',
      connection: { title: 'Vice Chief of Army Staff', target: 'vice-chief', kind: 'Example appointment', source: 'https://www.nepalarmy.mil.np/press-release/2723' },
    },
    'Major General': {
      badge: 'mg',
      meaning: 'Uparathi sits between Lieutenant General and Brigadier General. Major Generals were appointed to head most regional divisions when the eight-division structure was restored.',
      connection: { title: 'Regional division chief', target: 'divisions', kind: 'Example appointment', source: 'https://en.himalpress.com/na-names-commander-of-all-eight-divisions/' },
    },
    'Brigadier General': {
      badge: 'bg',
      meaning: 'Sahayak Rathi is the junior general-officer rank. A Brigadier General served as acting chief of Far-Western Division when the divisions were restored.',
      connection: { title: 'Acting division chief', target: 'divisions', kind: 'Example appointment', source: 'https://en.himalpress.com/na-names-commander-of-all-eight-divisions/' },
    },
    Colonel: {
      badge: 'colonel',
      meaning: 'Mahasenani is the senior field-grade rank below Brigadier General. The officer’s appointment determines where they serve.',
      connection: armyHeadquarters,
    },
    'Lieutenant Colonel': {
      badge: 'ltc',
      meaning: 'Pramukh Senani is the field-grade rank between Colonel and Major.',
      connection: armyDivisions,
    },
    Major: {
      badge: 'major',
      meaning: 'Senani is the first field-grade officer rank, immediately above Captain.',
      connection: armyDivisions,
    },
    Captain: {
      badge: 'captain',
      meaning: 'Sahasenani is the senior company-grade rank, above Lieutenant and below Major.',
      connection: armyDivisions,
    },
    Lieutenant: {
      badge: 'lieutenant',
      meaning: 'Upasenani is the company-grade rank between Captain and Second Lieutenant.',
      connection: armyDivisions,
    },
    'Second Lieutenant': {
      badge: 'secondLieutenant',
      meaning: 'Sahayak Senani is the entry commissioned officer rank in the regular ladder.',
      connection: armyDivisions,
    },
    'Chief Warrant Officer': {
      badge: 'cwo',
      meaning: 'Pramukh Subedar, also called Subedar Major, is the senior warrant-officer rank.',
      connection: armyDivisions,
    },
    'Warrant Officer First Class': {
      badge: 'wo1',
      meaning: 'Subedar is the middle warrant-officer rank, below Chief Warrant Officer and above Jamadar.',
      connection: armyDivisions,
    },
    'Warrant Officer Second Class': {
      badge: 'wo2',
      meaning: 'Jamadar is the first warrant-officer rank in the regular ladder.',
      connection: armyDivisions,
    },
    Sergeant: {
      badge: 'sergeant',
      meaning: 'Hudda is the senior non-commissioned rank in the regular ladder, above Corporal.',
      connection: armyDivisions,
    },
    Corporal: {
      badge: 'corporal',
      meaning: 'Amaldar is a non-commissioned rank between Sergeant and Lance Corporal.',
      connection: armyDivisions,
    },
    'Lance Corporal': {
      badge: 'lanceCorporal',
      meaning: 'Pyuth is the first non-commissioned rank above Private. The published Army chart shows one chevron.',
      connection: armyDivisions,
    },
    Private: {
      badge: null,
      meaning: 'Sipahi is the entry soldier rank. The Army’s published rank table shows no insignia for Private.',
      connection: armyDivisions,
    },
  },
}
