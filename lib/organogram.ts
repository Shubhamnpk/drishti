import { MINISTRY_BY_NAME, PORTFOLIO_CHANGES, PORTFOLIO_SOURCES } from './federal-ministries'
import { DIVISIONS, DIVISION_SECTIONS } from './organogram-divisions'
import { PROVINCIAL_PORTFOLIOS } from './organogram-provinces'
import { MINISTERS, PRIME_MINISTER } from '@/lib/cabinet'
import { PROVINCES as ADMIN_PROVINCES } from '@/lib/geo-constants'
import { CONSTITUTION_READER } from '@/lib/constitution'

// Structure of the Government of Nepal from the Constitution of Nepal 2015
// (as amended) plus the current holders verified in December 2026.
//
// This file is imported by a client component, so keep it plain data with no
// server-only imports. A node can appear in both trees (by branch and by
// tier): the node map holds the facts, the tree types hold the placement.

// Protocol ranks refer to people at official functions, never to their institutions.
export const PROTOCOL_URL = 'https://giwmscdnone.gov.np/media/files/Protocol%20and%20Consular%20Handbook-2024%20%281%29_7fgiprz_inecjqi.pdf#page=84'
export const PROTOCOL: Partial<Record<string, { office: string; order: number }>> = {
  president: { office: 'President', order: 1 },
  'vice-president': { office: 'Vice President', order: 2 },
  pm: { office: 'Prime Minister', order: 3 },
  'supreme-court': { office: 'Chief Justice', order: 4 },
  hor: { office: 'Speaker', order: 5 },
  na: { office: 'Chairperson', order: 5 },
}

export type OrgBranch = 'executive' | 'legislature' | 'judiciary' | 'constitutional' | 'state'
export type OrgTier = 'national' | 'provincial' | 'district' | 'local'

export type OrgHolder = {
  name: string
  role?: string
  note?: string
  href?: string
}

export type OrgStat = { label: string; value: string }
export type OrgLink = { label: string; href: string }

export type OrgNode = {
  id: string
  title: string
  titleNe?: string
  romanNe?: string
  branch: OrgBranch
  tier: OrgTier
  rank?: 1 | 2 | 3
  kind?: string
  summary: string
  tagline?: string
  article?: string
  holders?: OrgHolder[]
  duties?: string[]
  stats?: OrgStat[]
  links?: OrgLink[]
  address?: string
  website?: string
  services?: string[]
}

export type OrgTree = {
  id: string
  children?: OrgTree[]
}

export const BRANCH_LABEL: Record<OrgBranch, string> = {
  executive: 'Executive',
  legislature: 'Legislature',
  judiciary: 'Judiciary',
  constitutional: 'Constitutional body',
  state: 'Coordination',
}

export const TIER_LABEL: Record<OrgTier, string> = {
  national: 'Federal',
  provincial: 'Provincial',
  district: 'District',
  local: 'Local',
}

type ProvinceRow = {
  province: string
  slug: string
  governor: string
  governorNote?: string
  cm: string
  seats: number
  speaker: string | null
  sources: [chief: string, cabinet: string, assembly: string]
  highCourt: string
}

type ProvinceOfficeSeed = Omit<ProvinceRow, 'province' | 'slug'>

const PROVINCE_OFFICIALS: Record<string, ProvinceOfficeSeed> = {
  Koshi: {
    governor: 'Surendra Labh Karna',
    governorNote: 'Also holds additional charge',
    cm: 'Hikmat Kumar Karki',
    seats: 93,
    speaker: 'Ambar Bahadur Bista',
    sources: [
      'https://english.ratopati.com/story/88382/the-position-of-koshi-province-chief-has-been-transferred-to-madhes-province-chief',
      'https://english.onlinekhabar.com/koshi-chief-minister-karki-rules-out-resignation-says-no-change-in-government-is-imminent.html',
      'https://old.psc.koshi.gov.np/files/document/20250123135343.pdf#page=7',
    ],
    highCourt: 'Biratnagar',
  },
  Madhesh: {
    governor: 'Surendra Labh Karna',
    cm: 'Saroj Kumar Yadav',
    seats: 107,
    speaker: 'Ram Ashish Yadav',
    sources: [
      'https://radionepalonline.com/en/2026/12/27/440619.html',
      'https://kathmandupost.com/politics/2026/12/27/madhesh-chief-minister-yadav-wins-confidence-vote',
      'https://english.onlinekhabar.com/ram-ashish-yadav-of-jsp-nepal-elected-speaker-of-madhesh-province-assembly.html',
    ],
    highCourt: 'Janakpur',
  },
  Bagmati: {
    governor: 'Deepak Prasad Devkota',
    cm: 'Kiran Thapa Magar',
    seats: 110,
    speaker: null,
    sources: [
      'https://english.ratopati.com/story/89304/emphasis-on-ensuring-the-rights-of-persons-with-disabilities',
      'https://thehimalayantimes.com/nepal/kiran-thapa-magar-appointed-bagmati-chief-minister',
      'https://ekantipur.com/bagmati-pradesh/2026/11/24/bagmati-speakers-post-has-been-vacant-for-14-months-uml-ncp-unable-to-reach-consensus-17-26.html',
    ],
    highCourt: 'Patan',
  },
  Gandaki: {
    governor: 'Dilli Raj Bhatta',
    cm: 'Surendra Raj Pandey',
    seats: 60,
    speaker: 'Krishna Prasad Dhital',
    sources: [
      'https://oph.gandaki.gov.np/minister-detail/',
      'https://english.ratopati.com/story/92267/what-will-happen-to-oli-prachandas-3-point-agreement-in-dharap-gandaki-and-lumbini',
      'https://www.risingnepaldaily.com/news/90028',
    ],
    highCourt: 'Pokhara',
  },
  Lumbini: {
    governor: 'Krishna Bahadur Gharti Magar',
    cm: 'Chet Narayan Acharya',
    seats: 87,
    speaker: 'Tularam Gharti Magar',
    sources: [
      'https://ocos.lumbini.gov.np/',
      'https://english.ratopati.com/story/92095/the-provincial-government-has-been-prioritizing-all-religions-customs-and-cultures-chief-minister-acharya',
      'https://english.ratopati.com/story/91560/meeting-between-speaker-aryal-and-lumbini-provincial-assembly-speaker',
    ],
    highCourt: 'Tulsipur',
  },
  Karnali: {
    governor: 'Yagya Raj Joshi',
    cm: 'Mangal Bahadur Shahi',
    seats: 40,
    speaker: 'Nanda Gurung',
    sources: [
      'https://oph.karnali.gov.np/',
      'https://kppc.karnali.gov.np/?page=1',
      'https://assembly.karnali.gov.np/en',
    ],
    highCourt: 'Surkhet',
  },
  Sudurpashchim: {
    governor: 'Najir Miya',
    cm: 'Khagraj Bhatta',
    seats: 53,
    speaker: 'Bhim Bahadur Bhandari',
    sources: [
      'https://oph.sudurpashchim.gov.np/pages/national-the-chief-of-the-provinces-so-3/',
      'https://ocmcm.sudurpashchim.gov.np/minister-detail/',
      'https://assembly.sudurpashchim.gov.np/office-bearers',
    ],
    highCourt: 'Dipayal',
  },
}

const PROVINCE_ROWS: ProvinceRow[] = ADMIN_PROVINCES.map(({ name, slug }) => ({
  province: name,
  slug,
  ...PROVINCE_OFFICIALS[name],
}))

export const PROVINCE_TOTAL_SEATS = PROVINCE_ROWS.reduce((sum, row) => sum + row.seats, 0)

type SubUnitSeed = { name: string; website?: string; acronym?: string; kind?: string; summary?: string }
type DeptSeed = {
  name: string
  status?: string
  nameNe?: string
  acronym?: string
  kind?: string
  summary: string
  address?: string
  website?: string
  services?: string[]
  links?: OrgLink[]
  children?: SubUnitSeed[]
}

function orgSlug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

// Ministry identity must survive a cabinet reshuffle. The slug fallback covers
// new ministries until they receive an explicit compact identifier.
export function getMinistryNodeId(ministryName: string): string {
  return MINISTRY_BY_NAME[ministryName]?.id ?? `ministry-${orgSlug(ministryName.replace(/^Ministry of /, ''))}`
}

// Departments and subordinate agencies under each federal ministry. Names follow
// the published ministry structures; field networks and sub-units show how each
// department branches into offices across the country.
const DEPARTMENTS_BY_MINISTRY: Record<string, DeptSeed[]> = {
  'ministry-opmcm': [
    {
      name: 'Information Technology and Digital Governance Office',
      kind: 'Office',
      summary: 'Coordinates government digital infrastructure, interoperability and information systems. It replaced the Department of Information Technology in 2083 BS.',
      website: 'https://www.doit.gov.np/pages/introduction-3/',
    },
    {
      name: 'National Statistics Office',
      acronym: 'NSO',
      kind: 'Central office',
      summary:
        'Central statistical authority responsible for the national decennial census, GDP national accounts, consumer price indices, and socio-economic surveys.',
      address: 'Thapathali, Kathmandu',
      website: 'https://nsonepal.gov.np',
      services: ['Population Census', 'National Accounts & GDP', 'Price & Labour Surveys', 'Open Data Portal'],
    },
    {
      name: 'Public Procurement Monitoring Office',
      acronym: 'PPMO',
      kind: 'Central office',
      summary:
        'Regulates public procurement under the Public Procurement Act, operates the national e-GP tender portal, and maintains contractor blacklists.',
      address: 'Tahachal, Kathmandu',
      website: 'https://bolpatra.gov.np',
      services: ['e-GP Procurement Portal', 'Standard Bidding Documents', 'Contractor Blacklisting', 'Procurement Audits'],
      links: [{ label: 'Live procurement tenders', href: '/procurement' }],
    },
    {
      name: 'National Investigation Department',
      acronym: 'NID',
      kind: 'Intelligence agency',
      summary:
        'National civilian intelligence agency gathering strategic security, counter-terrorism, and public order intelligence for the federal executive.',
      address: 'Singha Durbar, Kathmandu',
      services: ['National Security Intelligence', 'Strategic Threat Assessment', 'Counter-Intelligence'],
    },
    {
      name: 'National Vigilance Centre',
      acronym: 'NVC',
      kind: 'Oversight body',
      summary:
        'Preventive anti-corruption and technical audit agency under the Prime Minister monitoring public works quality and public officials’ asset declarations.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://nvc.gov.np',
      services: ['Technical Audits of Public Works', 'Asset Declaration Monitoring', 'Citizen Grievance Redressal'],
    },
    {
      name: 'Investment Board Nepal',
      acronym: 'IBN',
      kind: 'Board',
      summary:
        'Chaired by the Prime Minister to facilitate, approve, and monitor large-scale public-private partnerships and foreign direct investment projects.',
      address: 'New Baneshwor, Kathmandu',
      website: 'https://ibn.gov.np',
      services: ['Mega-Project Facilitation', 'PPP Approvals', 'Foreign Investment Single-Window'],
      links: [{ label: 'Infrastructure projects', href: '/projects' }],
    },
  ],
  'ministry-defence': [
    {
      name: 'Nepali Army',
      acronym: 'NA',
      kind: 'Defence force',
      summary:
        'The President is supreme commander under Article 267. The Chief of Army Staff leads military operations. Mobilisation under Article 267(6) requires a National Security Council recommendation and a cabinet decision, followed by a presidential declaration and House approval within one month. The national army defends sovereignty and territorial integrity, supports disaster response and civil reconstruction, and contributes troops to United Nations peacekeeping missions.',
      address: 'Bhadrakali, Kathmandu',
      website: 'https://nepalarmy.mil.np',
      services: ['National defence', 'Disaster response and rescue', 'UN peacekeeping', 'Civil-military coordination'],
      children: [
        { name: 'Chief of Army Staff', acronym: 'COAS', kind: 'Military command', summary: 'The President appoints and removes the Chief of Army Staff on the recommendation of the Council of Ministers. The chief directs the Army through Army Headquarters.', website: 'https://www.moljpa.gov.np/public/uploads/238f7219-492b-40af-a919-c94c35f9c269.pdf#page=202' },
      ],
    },
  ],
  'ministry-finance': [
    {
      name: 'Public Finance Management Training Center',
      kind: 'Training centre',
      summary: 'Trains public officials in public finance, revenue administration and government accounting.',
      website: 'https://pfmtc.gov.np/pages/introduction/',
    },
    {
      name: 'Department of Revenue Investigation',
      nameNe: 'राजस्व अनुसन्धान विभाग',
      acronym: 'DRI',
      kind: 'Department',
      status: 'Abolition proposed',
      summary: 'As of 29 December 2026, Finance still lists this department. The Finance Committee approved a report proposing abolition. Parliament’s tracker shows committee review, with no recorded final passage or presidential authentication. The proposed 60-day period for transferring records would start when the law takes effect.',
      links: [
        { label: 'Federal Parliament · Bill 13, 2083', href: 'https://digital.parliament.gov.np/bills/86170451-459b-47ea-b7f2-c31d7b3f0870' },
        { label: 'Finance Committee meeting notice', href: 'https://na.parliament.gov.np/index.php/np/event/5844' },
        { label: 'December committee report', href: 'https://www.ratopati.com/story/613533/report-on-bill-to-abolish-revenue-investigation-department-passed-by-parliamentary-committee' },
        { label: 'Pending cases, November 2026', href: 'https://bizmandu.com/content/20261125163343.html' },
        { label: 'Finance Ministry reform report', href: 'https://risingnepaldaily.com/news/83033' },
        { label: 'Case transfer and proposed legislation', href: 'https://www.newbusinessage.com/news/50519/when-dri-goes--what-happens-to-its-cases-/' },
      ],
      address: 'Hariharbhawan, Lalitpur',
      website: 'https://www.dri.gov.np/',
    },
    {
      name: 'Department of Money Laundering Investigation',
      acronym: 'DMLI',
      kind: 'Department',
      summary:
        'Investigates money laundering, terrorist financing, and illicit asset accumulation in coordination with Nepal Rastra Bank FIU.',
      address: 'Pulchowk, Lalitpur',
      website: 'https://dmli.gov.np',
      services: ['Anti-Money Laundering Inquiries', 'Asset Freezing Orders', 'Financial Crime Prosecution'],
    },
    {
      name: 'Inland Revenue Department',
      acronym: 'IRD',
      summary:
        'Administers domestic taxes including income tax, value added tax and excise, registers taxpayers and runs the tax administration offices in every district.',
      address: 'Lazimpat, Kathmandu',
      website: 'https://ird.gov.np',
      services: ['PAN registration', 'VAT and income tax collection', 'Excise administration', 'Tax clearance certificates'],
      children: [
        { name: 'Inland Revenue Offices', kind: 'Field network', summary: 'District and regional tax offices that assess and collect domestic revenue.' },
        { name: 'Taxpayer Service Centres', kind: 'Service desk', summary: 'Front-desk help for returns, registration and tax clearance.' },
      ],
    },
    {
      name: 'Department of Customs',
      acronym: 'DoC',
      summary:
        'Manages international border checkpoints, assesses tariffs and collects customs revenue, and runs the automated customs clearance system.',
      address: 'Tripureshwor, Kathmandu',
      website: 'https://customs.gov.np',
      services: ['Customs clearance', 'Tariff collection', 'Cross-border trade control', 'Anti-smuggling operations'],
      children: [
        { name: 'Customs Offices at Border Points', kind: 'Field network', summary: 'Checkpoints along the Nepal-India and Nepal-China borders.' },
      ],
    },
    {
      name: 'Financial Comptroller General Office',
      kind: 'Central office',
      acronym: 'FCGO',
      summary:
        'Maintains the single treasury account, controls government payments, disburses salaries and pensions and produces consolidated public accounts.',
      address: 'Anamnagar, Kathmandu',
      website: 'https://fcgo.gov.np',
      services: ['Treasury single account', 'Government payroll and pensions', 'Expenditure control', 'Annual accounts'],
    },
    {
      name: 'Public Debt Management Office',
      kind: 'Central office',
      acronym: 'PDMO',
      summary:
        'Manages domestic and external public debt, records loan agreements and prepares debt sustainability and repayment reports for the government.',
      address: 'Kathmandu',
      website: 'https://pdmo.gov.np',
      services: ['Public debt records', 'Loan repayment', 'Debt sustainability analysis'],
    },
    {
      name: 'Nepal Rastra Bank',
      acronym: 'NRB',
      kind: 'Autonomous central bank',
      links: [{ label: 'Nepal Rastra Bank Act, section 3', href: 'https://www.nrb.org.np/contents/uploads/2020/04/nepal_rastra_bank_act_2002_english.pdf#page=4' }],
      summary:
        'Nepal Rastra Bank is an autonomous body under section 3 of its Act. It issues currency, conducts monetary policy, supervises banks and financial institutions and manages foreign exchange reserves.',
      address: 'Baluwatar, Kathmandu',
      website: 'https://nrb.org.np',
      services: ['Monetary policy', 'Bank supervision', 'Foreign exchange regulation', 'Currency issuance'],
      children: [
        { name: 'Banking and Financial Institutions Regulation', kind: 'Department', summary: 'Supervises licensed banks, finance companies and microfinance institutions.' },
        { name: 'Foreign Exchange Management', kind: 'Department', summary: 'Administers exchange rates, remittances and foreign currency rules.' },
      ],
    },
  ],
  'ministry-law': [
    {
      name: 'Nepal Law Commission',
      kind: 'Commission',
      summary:
        'Reviews and recommends legal reform, drafts proposed legislation and maintains the official record of laws and constitutional texts.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://lawcommission.gov.np',
      services: ['Legal drafting', 'Law reform studies', 'Publication of laws'],
    },
  ],
  'ministry-foreign': [
    {
      name: 'Department of Passports',
      acronym: 'DoP',
      summary:
        'Issues biometric electronic passports to Nepali citizens, verifies applications and operates passport collection and enquiry services.',
      address: 'Tripureshwor, Kathmandu',
      website: 'https://passportnepal.gov.np',
      services: ['e-Passport issuance', 'Passport verification', 'Urgent booking', 'Travel documents'],
      children: [
        { name: 'District Passport Collection Centres', kind: 'Field network', summary: 'Passport collection and biometric enrolment across districts.' },
      ],
    },
    {
      name: 'Department of Consular Services',
      website: 'https://www.nepalconsular.gov.np/pages/contact-address-7/',
      kind: 'Department',
      summary:
        'Protects Nepali citizens abroad, coordinates consular assistance with missions and handles consular authentication and welfare cases.',
      services: ['Citizen welfare abroad', 'Consular authentication', 'Repatriation support'],
    },
    {
      name: 'Nepali Diplomatic Missions Abroad',
      kind: 'Diplomatic network',
      summary:
        'Embassies, high commissions and consulates that represent Nepal and deliver services to citizens in host countries.',
      children: [
        { name: 'Embassies and High Commissions', kind: 'Mission', summary: 'Nepali diplomatic missions in partner countries.' },
        { name: 'Consulates', kind: 'Mission', summary: 'Consular posts providing passport, visa and citizen services.' },
      ],
    },
  ],
  'ministry-energy': [
    {
      name: 'Department of Electricity Development',
      acronym: 'DoED',
      summary:
        'Licenses hydropower generation, transmission and distribution projects, regulates the electricity sector and promotes private investment.',
      address: 'Kamaladi, Kathmandu',
      website: 'https://doed.gov.np',
      services: ['Hydropower licensing', 'Generation and transmission regulation', 'Survey permits'],
    },
    {
      name: 'Nepal Electricity Authority',
      acronym: 'NEA',
      kind: 'State enterprise',
      summary:
        'State-owned power utility responsible for generation, transmission and distribution of electricity across the country.',
      address: 'Durbarmarg, Kathmandu',
      website: 'https://nea.org.np',
      services: ['Electricity supply', 'New meter connections', 'Transmission lines', 'Power purchase agreements'],
      children: [
        { name: 'Provincial and Distribution Offices', kind: 'Field network', summary: 'Regional distribution centres and customer service offices.' },
        { name: 'Load Dispatch Centre', kind: 'Operations', summary: 'Balances the national grid and schedules power dispatch.' },
      ],
    },
    {
      name: 'Department of Water Resources and Irrigation',
      acronym: 'DWRI',
      summary:
        'Plans and builds irrigation systems, manages river training and watershed works and maintains irrigation canals with water user associations.',
      address: 'Jalajung, Kathmandu',
      website: 'https://dwri.gov.np',
      services: ['Irrigation projects', 'River training', 'Water user associations', 'Watershed management'],
      children: [
        { name: 'Irrigation Management Offices', kind: 'Field network', summary: 'Regional and divisional offices operating and maintaining irrigation systems.' },
      ],
    },
    {
      name: 'Water and Energy Commission Secretariat',
      acronym: 'WECS',
      kind: 'Secretariat',
      summary:
        'Coordinates water and energy policy, studies river basins and advises the Water and Energy Commission on resource development.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://wecs.gov.np',
      services: ['Water and energy policy', 'River basin planning', 'Inter-agency coordination'],
    },
    {
      name: 'Department of Hydrology and Meteorology',
      acronym: 'DHM',
      summary:
        'Monitors weather, river flows and flood risks, issues forecasts and warnings and maintains the national climate and hydrological archive.',
      address: 'Babarmahal, Kathmandu',
      website: 'https://dhm.gov.np',
      services: ['Weather forecasts', 'Flood early warning', 'Climate data', 'Hydrological stations'],
      children: [
        { name: 'Meteorological Stations', kind: 'Field network', summary: 'Weather stations and observation points across the country.' },
        { name: 'Hydrological Stations and Flood Warning Centres', kind: 'Field network', summary: 'River gauges and flood warning offices in major basins.' },
      ],
    },
    {
      name: 'Alternative Energy Promotion Centre',
      acronym: 'AEPC',
      kind: 'Centre',
      summary:
        'Promotes renewable and alternative energy such as solar, micro-hydro and biogas, and manages clean energy subsidy programmes.',
      address: 'Kharipati, Bhaktapur',
      website: 'https://aepc.gov.np',
      services: ['Renewable energy subsidy', 'Solar and micro-hydro', 'Clean cooking', 'Mini-grids'],
    },
  ],
  'ministry-home': [
    {
      name: 'Department for Management of Proceeds of Crime',
      summary: 'Manages assets and proceeds of crime in accordance with court orders and applicable law.',
      links: [{ label: 'Home Affairs directory', href: 'https://www.moha.gov.np/en/offices' }],
    },
    {
      name: 'Department of Narcotics Control',
      summary: 'Coordinates government narcotics control programmes under the Ministry of Home Affairs.',
      links: [{ label: 'Home Affairs directory', href: 'https://www.moha.gov.np/en/offices' }],
    },
    {
      name: 'Nepal Police Headquarters',
      acronym: 'NP',
      kind: 'Police force',
      summary:
        'National civil police responsible for law and order, crime investigation, traffic management and public safety.',
      address: 'Naxal, Kathmandu',
      website: 'https://nepalpolice.gov.np',
      services: ['Emergency response 100', 'Criminal investigation', 'Police clearance report', 'Traffic control'],
      children: [
        { name: 'Central Investigation Bureau', acronym: 'CIB', kind: 'Bureau', summary: 'Specialised investigations into organised and serious crime.' },
        { name: 'District Police Offices', kind: 'Field network', summary: 'District-level police command and community policing units.' },
      ],
    },
    {
      name: 'Armed Police Force Headquarters',
      acronym: 'APF',
      kind: 'Police force',
      summary:
        'Paramilitary police force guarding borders and vital installations, supporting disaster rescue and carrying out riot and VIP security duties.',
      address: 'Halchowk, Kathmandu',
      website: 'https://apf.gov.np',
      services: ['Border security', 'Disaster search and rescue', 'VIP security', 'Riot control'],
      children: [
        { name: 'Border Security Offices', kind: 'Field network', summary: 'Border outposts and border security offices along the frontiers.' },
        { name: 'Disaster Response Units', kind: 'Specialist unit', summary: 'Search and rescue teams deployed during earthquakes and floods.' },
      ],
    },
    {
      name: 'Department of Immigration',
      acronym: 'DoI',
      summary:
        'Regulates entry and exit at border points, issues visas, extends tourist visas and manages restricted-area trekking permits.',
      address: 'Kalikasthan, Kathmandu',
      website: 'https://immigration.gov.np',
      services: ['Visa issuance and extension', 'Trekking permits', 'Arrival and departure control', 'Work visas'],
      children: [
        { name: 'Border Immigration Offices', kind: 'Field network', summary: 'Immigration desks at international airports and land border points.' },
      ],
    },
    {
      name: 'Department of National ID and Civil Registration',
      website: 'https://donidcr.gov.np/',
      kind: 'Department',
      summary:
        'Coordinates civil registration including birth, death and marriage records and the national identity card programme.',
      address: 'Kathmandu',
      services: ['Citizenship and civil registration records', 'National ID enrolment', 'Vital statistics'],
    },
    {
      name: 'National Disaster Risk Reduction and Management Authority',
      acronym: 'NDRRMA',
      kind: 'Authority',
      summary:
        'Coordinates disaster preparedness, response, recovery and risk reduction across ministries, provinces and local units and runs the BIPAD disaster portal.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://bipadportal.gov.np',
      services: ['BIPAD disaster portal', 'Emergency relief coordination', 'Post-disaster reconstruction', 'Multi-hazard alerts'],
    },
    {
      name: 'District Administration Offices',
      acronym: 'DAO',
      kind: 'Field network',
      summary:
        'The 77 district executive offices headed by Chief District Officers: law and order, citizenship, passport recommendations, NGO registration and district disaster committees.',
      services: ['Citizenship certificates', 'Passport recommendations', 'District law and order', 'Arms licensing', 'NGO registration'],
      links: [{ label: 'Agencies in districts', href: '/agencies' }],
    },
  ],
  'ministry-infra': [
    {
      name: 'Department of Local Infrastructure Development',
      summary: 'Supports local and provincial infrastructure projects and technical coordination across the seven provinces.',
      website: 'https://doli.gov.np/pages/introductions/',
    },
    {
      name: 'Department of Roads',
      acronym: 'DoR',
      summary:
        'Builds and maintains the national highway network, strategic bridges and road safety infrastructure through regional and division offices.',
      address: 'Babar Mahal, Kathmandu',
      website: 'https://dor.gov.np',
      services: ['National highways', 'Strategic bridges', 'Road maintenance', 'Road safety works'],
      children: [
        { name: 'Division Road Offices', kind: 'Field network', summary: 'Division offices that maintain highways and execute road projects in their areas.' },
        { name: 'National Highway Project Offices', kind: 'Project office', summary: 'Dedicated project directorates for major highway and tunnel works.' },
      ],
    },
    {
      name: 'Department of Transport Management',
      acronym: 'DoTM',
      summary:
        'Registers vehicles, issues driving licences, sets public transport fares and regulates transport operators.',
      address: 'Ekantakuna, Lalitpur',
      website: 'https://dotm.gov.np',
      services: ['Driving licences', 'Vehicle registration and transfer', 'Public transport fares', 'Route permits'],
    },
    {
      name: 'Department of Railway',
      kind: 'Department',
      summary:
        'Plans and develops railway lines and rail transport services, including cross-border links and urban rail studies.',
      services: ['Railway planning', 'Track and station development', 'Rail operations'],
    },
    {
      name: 'Department of Urban Development and Building Construction',
      acronym: 'DUDBC',
      summary:
        'Sets building codes, plans urban infrastructure and builds government buildings, schools, hospitals and public facilities.',
      address: 'Babar Mahal, Kathmandu',
      website: 'https://dudbc.gov.np',
      services: ['Building code enforcement', 'Government buildings', 'Urban development plans', 'Safe school construction'],
      children: [
        { name: 'Division Offices', kind: 'Field network', summary: 'Regional offices supervising public building works across districts.' },
      ],
    },
    {
      name: 'Department of Water Supply and Sewerage Management',
      acronym: 'DWSSM',
      summary:
        'Plans and delivers drinking water and sanitation projects, regulates water supply schemes and supports local water utilities.',
      address: 'Panipokhari, Kathmandu',
      website: 'https://dwssm.gov.np',
      services: ['Drinking water schemes', 'Sewerage and sanitation', 'Water quality', 'Local water utility support'],
    },
  ],
  'ministry-science': [
    {
      name: 'B. P. Koirala Memorial Planetarium, Observatory and Science Museum',
      nameNe: 'बीपी कोइराला मेमोरियल प्लानेटोरियम, अब्जरभेटरी र विज्ञान सङ्ग्रहालय',
      kind: 'Science institution',
      summary: 'Provides public science and astronomy education. The ministry lists this institution alongside the academy in its proposed structure.',
      website: 'https://sciencemuseum.gov.np/en/page/science-museum',
    },
    {
      name: 'Nepal Academy of Science and Technology',
      acronym: 'NAST',
      kind: 'Academy',
      summary:
        'Promotes scientific research, advises government on science policy and runs research grants and laboratories.',
      address: 'Khumaltar, Lalitpur',
      website: 'https://nast.gov.np',
      services: ['Science research grants', 'Science policy advice', 'National laboratories', 'Science awards'],
    },
  ],
  'ministry-women': [
    {
      name: 'Social Welfare Council',
      kind: 'Statutory council',
      summary: 'Coordinates social welfare activities and the affiliation of social organizations.',
      links: [{ label: 'Ministry mandate', href: 'https://www.mowcsc.gov.np/pages/intro-6/' }],
    },
    {
      name: 'National Child Rights Council',
      kind: 'Council',
      summary:
        'Coordinates child rights protection, monitors child welfare institutions and advises government on child rights policy.',
      services: ['Child rights monitoring', 'Inspection of child care homes', 'Child protection policy'],
    },
    {
      name: 'Social Security Fund',
      acronym: 'SSF',
      links: [{ label: 'Social security portfolio under the 2083 rules', href: 'https://www.mowcsc.gov.np/pages/scope-16/' }],
      kind: 'Fund',
      summary:
        'Contributory social security scheme providing pensions, medical benefits and accident cover to formal and informal workers.',
      address: 'Kathmandu',
      website: 'https://ssf.gov.np',
      services: ['Old-age pension', 'Medical insurance', 'Accident and maternity benefits', 'Scheme registration'],
    },
  ],
  'ministry-land': [
    {
      name: 'Land Problem Settlement Committee',
      nameNe: 'भूमि समस्या समाधान समिति',
      kind: 'Committee',
      summary: 'Coordinates land settlement procedures and verification of landless households.',
      website: 'https://lirc.gov.np/',
    },
    {
      name: 'Survey Department',
      website: 'https://dos.gov.np/',
      acronym: 'Napi',
      summary:
        'Conducts cadastral surveys, maintains land parcel maps and boundaries and issues survey maps and measurement reports.',
      address: 'Minbhawan, Kathmandu',
      services: ['Cadastral mapping', 'Land boundary verification', 'Plot measurement', 'Survey maps'],
      children: [
        { name: 'Survey Offices', kind: 'Field network', summary: 'District survey offices handling parcel maps, subdivisions and boundary checks.' },
      ],
    },
    {
      name: 'Department of Land Management and Archive',
      website: 'https://www.dolma.gov.np/office/dept/content',
      kind: 'Department',
      summary:
        'Implements land reform policy, manages public land and land records and runs land administration training and research.',
      services: ['Land reform policy', 'Public land management', 'Land records'],
      children: [
        { name: 'Land Revenue Offices', acronym: 'Malpot', kind: 'Field network', summary: 'District land revenue offices register deeds, mortgages and ownership transfers.' },
      ],
    },
    {
      name: 'Office of the Registrar of Cooperatives',
      kind: 'Registrar',
      website: 'https://ocor.gov.np/',
      links: [{ label: 'Merger notice', href: 'https://ctrc.gov.np/' }],
      address: 'New Baneshwor, Kathmandu',
      summary: 'The Department of Cooperatives and the Cooperative Training and Research Center merged into this office in 2083 BS. It oversees federal cooperatives and training.',
    },
    {
      name: 'National Cooperative Regulatory Authority',
      kind: 'Regulator',
      summary: 'Sets regulatory standards for savings and credit cooperatives under its statutory mandate.',
    },
    {
      name: 'Office of the Problematic Cooperatives Management Committee',
      kind: 'Committee office',
      summary: 'Handles the management of cooperatives formally declared problematic.',
    },
    {
      name: 'Department of National Personnel Records',
      website: 'https://pis.gov.np/',
      summary: 'Maintains personnel records for government service.',
    },
    {
      name: 'Land Management Training Centre',
      kind: 'Training centre',
      summary: 'Provides technical training in surveying, mapping and land administration.',
    },
    {
      name: 'Guthi Sansthan',
      kind: 'Statutory body',
      summary: 'Administers public guthi trusts and their endowed property.',
    },
  ],
  'ministry-health': [
    {
      name: 'Health Emergency and Disaster Management Unit',
      nameNe: 'स्वास्थ्य आपतकालिन तथा विपद् व्यवस्थापन इकाई',
      kind: 'Unit',
      summary: 'Coordinates the ministry response to public health emergencies and disasters.',
      website: 'https://mohp.gov.np/pages/health-emergency-and-devability-management-unit',
    },
    {
      name: 'One-Stop Crisis Management Centres',
      acronym: 'OCMC', kind: 'Hospital service',
      summary: 'Hospital-based centres coordinate medical, psychosocial and referral support for survivors of gender-based violence. This is a service network within the health portfolio.',
      links: [{ label: 'Annual Health Report 2081/82', href: 'https://giwmscdnone.gov.np/media/pdf_upload/Annual%20Health%20Report-081-82_evub4er.pdf#page=188' }],
    },
    {
      name: 'Department of Ayurveda and Alternative Medicine',
      summary: 'Coordinates Ayurveda and other recognized systems of traditional and alternative medicine.',
      links: [{ label: 'Health ministry department directory', href: 'https://mohp.gov.np/pages/the-departments-under-the-ministry-14/' }],
    },
    {
      name: 'Department of Health Services',
      acronym: 'DoHS',
      summary:
        'Implements national health programmes, manages public health facilities and coordinates disease control, maternal health and immunisation.',
      address: 'Ramshah Path, Kathmandu',
      website: 'https://dohs.gov.np',
      services: ['Immunisation programme', 'Maternal and child health', 'Disease control', 'Hospital services'],
    },
    {
      name: 'Department of Drug Administration',
      acronym: 'DDA',
      summary:
        'Regulates medicines, medical devices and pharmacies, issues manufacturing and import licences and monitors drug quality.',
      address: 'Bijulibazar, Kathmandu',
      website: 'https://dda.gov.np',
      services: ['Drug registration', 'Pharmacy licensing', 'Drug quality inspection', 'Adverse drug reporting'],
    },
    {
      name: 'Department of Food Technology and Quality Control',
      acronym: 'DFTQC',
      summary:
        'Sets food standards, inspects food businesses and laboratories and enforces food safety and quality rules.',
      address: 'Babarmahal, Kathmandu',
      website: 'https://dftqc.gov.np',
      services: ['Food standards', 'Food inspection', 'Laboratory testing', 'Food safety complaints'],
    },
    {
      name: 'Health Insurance Board',
      acronym: 'HIB',
      kind: 'Board',
      summary:
        'Runs the national health insurance programme, enrols families and reimburses empanelled health facilities.',
      address: 'Lalitpur',
      website: 'https://hib.gov.np',
      services: ['Health insurance enrolment', 'Hospital empanelment', 'Claim settlement', 'Benefit packages'],
    },
    {
      name: 'Nepal Health Research Council',
      acronym: 'NHRC',
      kind: 'Council',
      summary:
        'Reviews and approves health research, funds ethical studies and advises government on research and public health policy.',
      address: 'Ramshah Path, Kathmandu',
      website: 'https://nhrc.gov.np',
      services: ['Research ethics review', 'Health research grants', 'Public health surveys'],
    },
  ],
  'ministry-education': [
    {
      name: 'Keshar Library',
      nameNe: 'केसर पुस्तकालय',
      kind: 'Library',
      summary: 'Provides public access to the Keshar Mahal collection in Kathmandu.',
      website: 'https://klib.gov.np/',
    },
    {
      name: 'Nepal National Library',
      kind: 'National library',
      website: 'https://www.nnl.gov.np/',
      summary: 'Preserves national publications and provides public reference and library services.',
    },
    {
      name: 'Department of Education',
      nameNe: 'शिक्षा विभाग',
      summary: 'Formed in 2083 BS by merging the Centre for Education and Human Resource Development and the Central Project Implementation Unit. Coordinates school education plans and standards with provinces and local governments.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://www.cehrd.gov.np/pages/1091213418/',
      children: [
        { name: 'Education Development and Coordination Units', acronym: 'EDCU', kind: 'Field network', summary: 'District units coordinate school education with local governments.' },
      ],
    },
    {
      name: 'National Examinations Board',
      acronym: 'NEB',
      kind: 'Board',
      summary:
        'Conducts school leaving certificate examinations and other national examinations and publishes results and certificates.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://neb.gov.np',
      services: ['Secondary examinations', 'Result publication', 'Certificates and transcripts'],
    },
    {
      name: 'Curriculum Development Centre',
      acronym: 'CDC',
      kind: 'Centre',
      summary:
        'Develops school curricula, textbooks and learning materials in line with national education policy.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://moecdc.gov.np',
      services: ['Curriculum development', 'Textbook approval', 'Learning materials'],
    },
    {
      name: 'University Grants Commission',
      acronym: 'UGC',
      kind: 'Commission',
      summary:
        'Coordinates higher education policy, allocates grants to universities and recognises higher education institutions and programmes.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://ugcnepal.edu.np',
      services: ['University grants', 'Programme recognition', 'Higher education quality assurance'],
    },
    {
      name: 'National Sports Council',
      acronym: 'NSC',
      kind: 'Council',
      summary:
        'Promotes sports, manages national sports associations and prepares athletes for national and international competitions.',
      address: 'Tripureshwor, Kathmandu',
      website: 'https://nsc.gov.np',
      services: ['Sports development', 'National associations', 'Athlete support', 'Sports infrastructure'],
    },
    {
      name: 'Council for Technical Education and Vocational Training',
      acronym: 'CTEVT',
      kind: 'Council',
      summary:
        'Oversees technical and vocational education, sets competency standards and affiliates training institutions.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://ctevt.org.np',
      services: ['TVET policy', 'Trade competency standards', 'Training provider affiliation', 'Skill testing'],
    },
  ],
  'ministry-culture': [
    {
      name: 'Nepal Copyright Registrar’s Office',
      nameNe: 'नेपाल प्रतिलिपि अधिकार रजिष्ट्रारको कार्यालय',
      kind: 'Office',
      summary: 'Registers copyright and provides copyright information.',
      website: 'https://tourism.gov.np/pages/organizational-structure/',
    },
    {
      name: 'National Archives',
      nameNe: 'राष्ट्रिय अभिलेखालय',
      kind: 'Office',
      summary: 'Preserves historical records and government archives.',
      website: 'https://tourism.gov.np/pages/organizational-structure/',
    },
    {
      name: 'Department of Tourism',
      kind: 'Department',
      summary:
        'Regulates trekking and travel businesses, manages tourism statistics and coordinates tourism promotion and visitor safety.',
      address: 'Bhrikutimandap, Kathmandu',
      services: ['Trekking agency licensing', 'Tourist safety', 'Tourism statistics', 'Tourism policy'],
    },
    {
      name: 'Nepal Tourism Board',
      acronym: 'NTB',
      kind: 'Board',
      summary:
        'Markets Nepal as a destination, runs tourism information centres and coordinates promotion campaigns at home and abroad.',
      address: 'Bhrikutimandap, Kathmandu',
      website: 'https://ntb.gov.np',
      services: ['Destination marketing', 'Tourist information centres', 'Promotion campaigns'],
    },
    {
      name: 'Department of Archaeology',
      kind: 'Department',
      summary:
        'Protects monuments, heritage sites and archaeological remains, issues excavation permissions and manages museum collections.',
      address: 'Ramshah Path, Kathmandu',
      website: 'https://departmentofarchaeology.gov.np',
      services: ['Heritage site protection', 'Monument conservation', 'Excavation permits', 'Museum management'],
      children: [
        { name: 'Archaeological Gardens and Site Offices', kind: 'Field network', summary: 'Site offices managing palaces, temples and excavated complexes.' },
      ],
    },
    {
      name: 'Civil Aviation Authority of Nepal',
      acronym: 'CAAN',
      kind: 'Authority',
      summary:
        'Regulates civil aviation safety and security, operates air navigation services and manages airports including Tribhuvan International Airport.',
      address: 'Babar Mahal, Kathmandu',
      website: 'https://caanepal.gov.np',
      services: ['Air safety regulation', 'Air traffic control', 'Airport management', 'Air operator certification'],
      children: [
        { name: 'Airport Offices', kind: 'Field network', summary: 'Offices operating international and domestic airports across Nepal.' },
      ],
    },
  ],
  'ministry-communication': [
    {
      name: 'Film Development Board',
      nameNe: 'चलचित्र विकास बोर्ड',
      kind: 'Board',
      summary: 'Supports development of the Nepali film sector.',
      website: 'https://moic.gov.np/pages/1671004/',
    },
    {
      name: 'Press Council Nepal',
      nameNe: 'प्रेस काउन्सिल नेपाल',
      kind: 'Council',
      summary: 'Promotes journalistic standards and monitors the press code of conduct.',
      website: 'https://moic.gov.np/pages/1671004/',
    },
    {
      name: 'Department of Printing',
      website: 'https://dop.gov.np/',
      summary: 'Publishes the Nepal Gazette and prints official government documents.',
      links: [{ label: 'Department annual report', href: 'https://giwmscdnone.gov.np/media/pdf_upload/AnnualReport-2082-083-DoP-2083-06-16-Final-Web_3ucgt1x.pdf#page=18' }],
    },
    {
      name: 'Department of Information and Broadcasting',
      website: 'https://doib.gov.np/',
      acronym: 'DIB',
      summary:
        'Runs government communication, registers and regulates media houses and coordinates government advertising and press policy.',
      address: 'Singha Durbar, Kathmandu',
      services: ['Government information', 'Media registration', 'Press accreditation', 'Broadcasting regulation'],
    },
    {
      name: 'Department of Postal Services',
      website: 'https://nepalpost.gov.np/',
      kind: 'Department',
      summary:
        'Operates the national postal network, delivers letters and parcels and provides postal savings and government document delivery.',
      address: 'Sundhara, Kathmandu',
      services: ['Postal delivery', 'EMS parcels', 'Postal savings', 'Government gazette delivery'],
      children: [
        { name: 'District Post Offices', kind: 'Field network', summary: 'District and area post offices delivering mail across the country.' },
      ],
    },
    {
      name: 'Nepal Telecommunications Authority',
      acronym: 'NTA',
      kind: 'Authority',
      summary:
        'Regulates telecommunications and internet services, licenses operators and manages radio frequency spectrum.',
      address: 'Lalitpur',
      website: 'https://nta.gov.np',
      services: ['Telecom licensing', 'Spectrum management', 'Quality of service monitoring', 'Consumer protection'],
    },
    {
      name: 'Public Service Broadcasting Nepal',
      acronym: 'PSB',
      kind: 'Public broadcaster',
      website: 'https://psbnepal.gov.np/',
      links: [{ label: 'Public broadcasting transition', href: 'https://psbnepal.gov.np/en/2026/01/31/nepal-television-marks-41-years-of-broadcasting-reaffirms-commitment-as-psb/' }],
      summary: 'Radio Nepal and Nepal Television operate within the public broadcaster formed by their merger.',
      children: [
        { name: 'Radio Nepal', kind: 'Radio service', summary: 'Public radio news and regional programming.' },
        { name: 'Nepal Television', kind: 'Television service', summary: 'Public television news and educational programming.' },
      ],
    },
    {
      name: 'Rastriya Samachar Samiti',
      acronym: 'RSS',
      kind: 'News agency',
      summary:
        'The national news agency, supplying news and photos to media across Nepal and covering state institutions.',
      services: ['National news wire', 'Photo service', 'Government coverage'],
    },
  ],
  'ministry-agriculture': [
    {
      name: 'Environmental Standards and Impact Study Centre',
      nameNe: 'वातावरणीय मापदण्ड तथा प्रभाव अध्ययन केन्द्र',
      kind: 'Centre',
      summary: 'Reviews environmental impact assessments and supports environmental standards.',
      website: 'https://www.moafe.gov.np/pages/center-for-environmental-criteria-and-impact-studies/',
    },
    {
      name: 'Agricultural Communication and Human Resource Development Centre',
      nameNe: 'कृषि सञ्चार तथा मानव संशाधन विकास केन्द्र',
      kind: 'Centre',
      summary: 'Produces agricultural information and supports professional training.',
      website: 'https://aitc.gov.np/',
    },
    {
      name: 'Department of Agriculture',
      acronym: 'DoA',
      summary:
        'Promotes crop production, manages agriculture extension and input programmes and supports farmers with training and technology.',
      address: 'Hariharbhawan, Lalitpur',
      website: 'https://doanepal.gov.np/',
      services: ['Crop development', 'Agriculture extension', 'Seed and fertilizer programmes', 'Farmer support'],
      children: [
        { name: 'Seed Quality Control Centre', kind: 'Centre', website: 'https://sqcc.gov.np/', summary: 'Monitors seed quality and certification under the Department of Agriculture.' },
        { name: 'National Plant Quarantine and Biosecurity Centre', kind: 'Centre', website: 'https://www.npponepal.gov.np/contacts', summary: 'Coordinates plant quarantine and biosecurity controls under the Department of Agriculture.' },
      ],
    },
    {
      name: 'Department of Livestock Services',
      acronym: 'DLS',
      summary:
        'Develops livestock and veterinary services, runs vaccination campaigns and regulates animal health and dairy programmes.',
      address: 'Hariharbhawan, Lalitpur',
      website: 'https://dls.gov.np',
      services: ['Animal health', 'Veterinary services', 'Livestock development', 'Dairy programmes'],
    },
    {
      name: 'Nepal Agricultural Research Council',
      acronym: 'NARC',
      kind: 'Council',
      summary:
        'Conducts agricultural research, develops improved crop and livestock varieties and advises government on agriculture science.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://narc.gov.np',
      services: ['Crop research', 'Livestock research', 'Seed and variety development', 'Research stations'],
    },
    {
      name: 'Department of Forests',
      nameNe: 'वन विभाग',
      website: 'https://dof.gov.np/',
      summary: 'Coordinates national forest programmes, forest research and training. Provincial governments administer division forest offices.',
    },
    {
      name: 'Department of National Parks and Wildlife Conservation',
      acronym: 'DNPWC',
      summary:
        'Manages national parks, wildlife reserves and conservation areas and protects endangered species.',
      address: 'Babarmahal, Kathmandu',
      website: 'https://dnpwc.gov.np',
      services: ['National parks', 'Wildlife protection', 'Conservation areas', 'Buffer zone programmes'],
      children: [
        { name: 'National Parks and Conservation Area Offices', kind: 'Field network', summary: 'Protected area offices managing parks, reserves and conservation areas.' },
      ],
    },
    {
      name: 'Department of Environment',
      website: 'https://doenv.gov.np/',
      kind: 'Department',
      summary:
        'Assesses environmental impact, monitors pollution and climate change and enforces environmental standards.',
      address: 'Babarmahal, Kathmandu',
      services: ['Environmental impact assessment', 'Pollution monitoring', 'Climate change coordination', 'Environmental permits'],
    },
    {
      name: 'Department of Plant Resources',
      website: 'https://www.dpr.gov.np/',
      kind: 'Department',
      summary:
        'Studies medicinal plants and plant biodiversity, manages herbal resources and operates research gardens.',
      address: 'Godavari, Lalitpur',
      services: ['Medicinal plant research', 'Herbal resource conservation', 'Botanical gardens'],
    },
  ],
  'ministry-industry': [
    {
      name: 'Micro, Cottage and Small Industries Promotion Center',
      kind: 'Promotion centre',
      summary: 'Supports entrepreneurship and the development of micro, cottage and small industries.',
      website: 'https://mcsipc.gov.np/pages/introduction/',
    },
    {
      name: 'Department of Industry',
      acronym: 'DoI',
      summary:
        'Registers factories and industries, monitors industrial policy compliance and promotes industrial investment.',
      address: 'Tripureshwor, Kathmandu',
      website: 'https://doi.gov.np',
      services: ['Industry registration', 'Industrial policy', 'Factory inspection', 'Investment support'],
    },
    {
      name: 'Department of Commerce, Supplies and Consumer Protection',
      kind: 'Department',
      summary:
        'Regulates internal trade, monitors market supply and prices and protects consumers against unfair trade practices.',
      services: ['Consumer protection', 'Market monitoring', 'Price and supply control', 'Trade licensing'],
    },
    {
      name: 'Department of Mines and Geology',
      acronym: 'DMG',
      summary:
        'Surveys mineral resources, grants mining licences and regulates mineral extraction and geological safety.',
      address: 'Lainchaur, Kathmandu',
      website: 'https://dmg.gov.np',
      services: ['Mining licences', 'Mineral surveys', 'Geological mapping', 'Mine safety'],
    },
    {
      name: 'Nepal Bureau of Standards and Metrology',
      acronym: 'NBSM',
      kind: 'Bureau',
      summary:
        'Sets national standards for goods, verifies weights and measures and operates metrology and testing laboratories.',
      address: 'Balkumari, Lalitpur',
      website: 'https://nbsm.gov.np',
      services: ['Product standards', 'Weights and measures', 'Laboratory testing', 'Certification'],
    },
    {
      name: 'Office of the Company Registrar',
      acronym: 'OCR',
      kind: 'Office',
      summary:
        'Registers companies, keeps the company register and monitors corporate filings and annual returns.',
      address: 'Tripureshwor, Kathmandu',
      website: 'https://ocr.gov.np',
      services: ['Company registration', 'Annual filings', 'Corporate records', 'Name reservation'],
    },
    {
      name: 'Nepal Oil Corporation',
      acronym: 'NOC',
      kind: 'State enterprise',
      summary:
        'State-owned importer and distributor of petroleum products that supplies fuel through depots and dealers nationwide.',
      address: 'Babarmahal, Kathmandu',
      website: 'https://noc.org.np',
      services: ['Petroleum imports', 'Fuel distribution', 'Depot operations', 'LPG supply'],
      children: [
        { name: 'Provincial Depots and Sales Centres', kind: 'Field network', summary: 'Depots and distribution offices supplying fuel across provinces.' },
      ],
    },
  ],
  'ministry-youth': [
    {
      name: 'Central Labour Advisory Council',
      nameNe: 'केन्द्रीय श्रम सल्लाहकार परिषद्',
      kind: 'Advisory council',
      summary: 'Advises the government on labour policy. The ministry chart identifies this as an advisory body.',
      website: 'https://moyle.gov.np/pages/organization-structure/',
    },
    {
      name: 'National Academy of Vocational Training',
      kind: 'Training academy',
      website: 'https://navt.gov.np/',
      summary: 'Provides employment-oriented occupational skills training.',
    },
    {
      name: 'Foreign Employment Board Secretariat',
      kind: 'Secretariat',
      website: 'https://feb.gov.np/about',
      summary: 'Supports migrant worker welfare and assistance to workers and their families.',
    },
    {
      name: 'Department of Labour and Occupational Safety',
      children: [
        { name: 'Occupational Safety and Health Centre', kind: 'Centre', website: 'https://www.oshc.gov.np/', summary: 'Provides workplace safety training and occupational health support.' },
      ],
      kind: 'Department',
      summary:
        'Enforces labour law and workplace safety, inspects establishments and handles labour dispute complaints.',
      address: 'Tripureshwor, Kathmandu',
      services: ['Labour inspections', 'Workplace safety', 'Labour complaints', 'Minimum wage enforcement'],
    },
    {
      name: 'Department of Foreign Employment',
      acronym: 'DoFE',
      summary:
        'Licenses manpower agencies, approves labour permits and protects Nepali migrant workers going abroad.',
      address: 'Tahachal, Kathmandu',
      website: 'https://dofe.gov.np',
      services: ['Manpower agency licensing', 'Labour permits', 'Migrant worker welfare', 'Complaint handling'],
    },
    {
      name: 'National Youth Council',
      kind: 'Council',
      summary:
        'Coordinates youth policy, supports youth organisations and promotes youth participation in national development.',
      services: ['Youth policy', 'Youth grants', 'Volunteer programmes'],
    },
    {
      name: 'National Employment Promotion Programme',
      nameNe: 'राष्ट्रिय रोजगार प्रवर्द्धन कार्यक्रम',
      kind: 'Programme',
      website: 'https://www.pmep.gov.np/nepp-introduction',
      summary: 'Supports employment, skills and entrepreneurship. Local governments provide services through their employment service centres.',
    },
  ],
}

// Additional agencies, regulators and public enterprises by portfolio.
const EXTRA_NODES: Record<string, DeptSeed[]> = {
  'ministry-finance': [
    { name: 'Securities Board of Nepal', acronym: 'SEBON', kind: 'Regulator', summary: 'Regulates and supervises the securities market, stock exchanges, brokers and listed companies.', address: 'Lazimpat, Kathmandu', website: 'https://sebon.gov.np', services: ['Securities market regulation', 'Company listings', 'Broker licensing', 'Investor protection'] },
    { name: 'Nepal Insurance Authority', acronym: 'NIA', kind: 'Regulator', summary: 'Regulates and supervises insurance companies, agents and insurance intermediaries.', services: ['Insurer licensing', 'Policyholder protection', 'Insurance supervision'] },
    { name: 'Deposit and Credit Guarantee Corporation', acronym: 'DCGC', kind: 'State institution', summary: 'Provides deposit and credit guarantees to protect depositors in licensed financial institutions.', services: ['Deposit guarantee', 'Credit guarantee'] },
  ],
  'ministry-foreign': [
    { name: 'Institute of Foreign Affairs', acronym: 'IFA', kind: 'Institute', summary: 'Trains diplomats, conducts foreign policy research and hosts policy dialogues on international affairs.', address: 'Tripureshwor, Kathmandu', services: ['Diplomatic training', 'Foreign policy research', 'Policy dialogues'] },
  ],
  'ministry-home': [
    { name: 'Department of Prison Management', website: 'https://www.dopm.gov.np/', kind: 'Department', summary: 'Manages prisons, prisoner welfare, correctional facilities and prison security.', services: ['Prison administration', 'Prisoner welfare', 'Correctional services'] },
  ],
  'ministry-infra': [
    { name: 'Nepal Water Supply Corporation', acronym: 'NWSC', kind: 'State enterprise', summary: 'State-owned water utility supplying drinking water and sewerage services in urban service areas.', address: 'Tripureshwor, Kathmandu', website: 'https://nwsc.gov.np', services: ['Drinking water distribution', 'Sewerage connections', 'Water tanker service'] },
  ],
  'ministry-health': [
    { name: 'Nepal Medical Council', acronym: 'NMC', kind: 'Council', summary: 'Registers medical practitioners and enforces medical ethics and professional standards.', website: 'https://nmc.org.np', services: ['Doctor registration', 'Medical ethics', 'Professional licensing'] },
    { name: 'Nepal Nursing Council', kind: 'Council', summary: 'Registers nurses and midwives and sets nursing education and practice standards.', services: ['Nurse registration', 'Midwifery standards', 'Nursing education recognition'] },
  ],
  'ministry-education': [
    { name: 'Education Review Office', website: 'https://ero.gov.np/', acronym: 'ERO', kind: 'Office', summary: 'Monitors school quality, inspects schools and publishes education reviews.' },
  ],
  'ministry-culture': [
    { name: 'Nepal Airlines Corporation', acronym: 'NAC', kind: 'State enterprise', summary: 'State-owned national flag carrier operating domestic and international flights.', address: 'Kantipath, Kathmandu', website: 'https://nepalairlines.com.np', services: ['International flights', 'Domestic flights', 'Cargo services'] },
    { name: 'Pashupati Area Development Trust', acronym: 'PADT', kind: 'Trust', summary: 'Manages the Pashupatinath temple area, religious heritage and pilgrimage facilities.', address: 'Pashupati, Kathmandu', services: ['Temple administration', 'Heritage conservation', 'Pilgrimage services'] },
    { name: 'Lumbini Development Trust', acronym: 'LDT', kind: 'Trust', summary: 'Develops and manages the Lumbini Buddhist pilgrimage and heritage area.', address: 'Lumbini, Rupandehi', services: ['Lumbini development', 'Buddhist heritage', 'Pilgrimage management'] },
  ],
  'ministry-communication': [
    { name: 'Nepal Telecom', acronym: 'NT', kind: 'State enterprise', summary: 'State-owned telecommunications operator providing fixed, mobile, internet and data services nationwide.', address: 'Jawalakhel, Lalitpur', website: 'https://ntc.net.np', services: ['Mobile services', 'Fixed telephone', 'Internet and data', 'Enterprise connectivity'] },
    { name: 'Gorkhapatra Sansthan', kind: 'State enterprise', summary: 'State-owned publishing house publishing Gorkhapatra and The Rising Nepal newspapers.', address: 'Dharma Path, Kathmandu', services: ['Newspaper publishing', 'Public notices', 'Government publications'] },
  ],
  'ministry-agriculture': [
    { name: 'Dairy Development Corporation', acronym: 'DDC', kind: 'State enterprise', summary: 'State-owned dairy processor and marketer collecting milk through cooperatives and supplying dairy products.', address: 'Lainchaur, Kathmandu', website: 'https://ddc.gov.np', services: ['Milk collection', 'Dairy processing', 'Milk distribution'] },
  ],
  'ministry-industry': [
    { name: 'Food Management and Trading Company', acronym: 'FMTC', kind: 'State enterprise', summary: 'State-owned company supplying subsidised food, managing food stocks and stabilising market prices.', address: 'Teku, Kathmandu', services: ['Subsidised food distribution', 'Market stabilisation', 'Food stock management'] },
  ],
}

const MINISTRY_IDS: string[] = []
const MINISTRY_CHILDREN: Record<string, OrgTree[]> = {}
const DEPARTMENT_NODES: OrgNode[] = []

function buildDepartmentTree(ministryId: string, ministryTitle: string, seeds: DeptSeed[]): OrgTree[] {
  const { chart, directory, rows } = DIVISIONS[ministryId]
  const divisions = rows.map(([title, titleNe, url]) => {
    const id = ministryId + '-' + orgSlug(title)
    DEPARTMENT_NODES.push({
      id, title, titleNe, branch: 'executive', tier: 'national', kind: 'Division',
      tagline: DIVISIONS[ministryId].proposed ? 'Proposed structure' : undefined,
      summary: title + ' is an internal division of the ' + ministryTitle + '.' +
        (DIVISIONS[ministryId].note ? ' ' + DIVISIONS[ministryId].note : ''),
      links: [
        ...(url ? [{ label: 'Division details', href: url }] : []),
        ...(directory !== chart ? [{ label: 'Organization chart', href: chart }] : []),
        { label: 'Ministry directory', href: directory },
      ],
    })
    const sections = DIVISION_SECTIONS[ministryId]?.[title]
    if (!sections) return { id }
    const proposed = DIVISIONS[ministryId].proposed
    const staffBased = ministryId === 'ministry-law'
    const children = sections.map(([name, nepali]) => {
      const sectionId = id + '-' + orgSlug(name)
      DEPARTMENT_NODES.push({
        id: sectionId, title: name + ' Section', titleNe: nepali + ' शाखा',
        branch: 'executive', tier: 'national', kind: 'Section',
        tagline: staffBased ? 'Staff assignments' : proposed ? 'Proposed structure' : title,
        summary: staffBased ? 'The ministry directory lists this work among officer assignments in the ' + title + '. Officers may work across sections.' : (proposed ? 'The proposed structure places this section in the ' : 'This section is part of the ') +
          title + ' of the ' + ministryTitle + '.',
        links: [
          { label: proposed ? 'Proposed organization chart' : 'Organization chart', href: chart },
          { label: 'Staff directory', href: directory },
        ],
      })
      return { id: sectionId }
    })
    return { id, children }
  })
  const departments = seeds.map(seed => {
    const deptId = `${ministryId}-${orgSlug(seed.name)}`
    const subTree: OrgTree[] = (seed.children ?? []).map((child, childIndex) => {
      const childId = `${deptId}-sub-${childIndex + 1}`
      DEPARTMENT_NODES.push({
        id: childId,
        title: child.name,
        titleNe: child.acronym === 'COAS' ? 'प्रधान सेनापति' : undefined,
        website: child.website,
        kind: child.kind ?? 'Office',
        branch: 'executive',
        tier: 'national',
        summary: child.summary ?? `A sub-unit under the ${seed.name} within the ${ministryTitle}.`,
        tagline: child.acronym,
      })
      if (child.acronym === 'COAS') {
        DEPARTMENT_NODES.push(
          { id: 'army-hq', title: 'Army Headquarters', titleNe: 'जङ्गी अड्डा', branch: 'executive', tier: 'national', kind: 'Command', summary: 'Army Headquarters coordinates operations under the Chief of Army Staff.' },
          { id: 'army-divisions', title: 'Divisional Commands', titleNe: 'पृतना मुख्यालयहरू', branch: 'executive', tier: 'national', kind: 'Command', summary: 'Regional army commands responsible for field formations.' },
        )
        return { id: childId, children: [{ id: 'army-hq', children: [{ id: 'army-divisions' }] }] }
      }
      return child.name === 'Radio Nepal' ? { id: childId, children: [{ id: 'regional-broadcasting' }] } : { id: childId }
    })
    DEPARTMENT_NODES.push({
      id: deptId,
      title: seed.name,
      titleNe: seed.nameNe,
      kind: seed.kind ?? 'Department',
      branch: 'executive',
      tier: 'national',
      summary: seed.summary,
      tagline: [seed.acronym, seed.status ?? seed.address].filter(Boolean).join(' · '),
      address: seed.address,
      website: seed.website,
      services: seed.services,
      article: `Portfolio · ${ministryTitle}`,
      links: [
        ...(seed.links ?? []),
        { label: 'Ministry reference', href: PORTFOLIO_SOURCES[ministryId] },
        ...(seed.website ? [{ label: seed.website.replace(/^https?:\/\//, ''), href: seed.website }] : []),
        { label: 'Agencies directory', href: '/agencies' },
      ],
    })
    if (seed.acronym === 'NP') subTree.push({ id: 'province-police' })
    return { id: deptId, children: subTree.length ? subTree : undefined }
  })
  return [...departments, ...divisions]
}

const MINISTER_NODES: OrgNode[] = []

const OPMCM_NAME = 'Office of the Prime Minister and Council of Ministers'
const OPMCM_ID = getMinistryNodeId(OPMCM_NAME)
MINISTRY_IDS.push(OPMCM_ID)
MINISTRY_CHILDREN[OPMCM_ID] = buildDepartmentTree(
  OPMCM_ID,
  OPMCM_NAME,
  DEPARTMENTS_BY_MINISTRY[OPMCM_ID] ?? [],
)
MINISTER_NODES.push({
  id: OPMCM_ID,
  title: OPMCM_NAME,
  titleNe: MINISTRY_BY_NAME[OPMCM_NAME].titleNe,
  romanNe: MINISTRY_BY_NAME[OPMCM_NAME].romanNe,
  kind: 'Cabinet office',
  branch: 'executive',
  tier: 'national',
  address: 'Singha Durbar, Kathmandu',
  website: 'https://opmcm.gov.np',
  summary:
    'The central executive secretariat supporting the Prime Minister and Council of Ministers. Coordinates inter-ministerial policy, cabinet decisions, governance reform, national statistics, procurement monitoring and national vigilance.',
  article: 'Constitution Part 7',
  holders: [
    {
      name: PRIME_MINISTER.name,
      role: `Prime Minister since ${PRIME_MINISTER.tookOffice}`,
      href: `/leadership/${PRIME_MINISTER.leaderId}`,
    },
  ],
  services: ['Cabinet Decisions', 'Inter-ministerial Coordination', 'National Policy Directives', 'Governance & Vigilance'],
  links: [
    { label: `${PRIME_MINISTER.name} profile`, href: `/leadership/${PRIME_MINISTER.leaderId}` },
    { label: 'Council of Ministers on /nepal', href: '/nepal' },
    { label: 'Ministry reference', href: PORTFOLIO_SOURCES[OPMCM_ID] },
    { label: 'opmcm.gov.np', href: 'https://opmcm.gov.np' },
  ],
})

const DEFENCE_NAME = 'Ministry of Defence'
const DEFENCE_ID = getMinistryNodeId(DEFENCE_NAME)
MINISTRY_IDS.push(DEFENCE_ID)
MINISTRY_CHILDREN[DEFENCE_ID] = buildDepartmentTree(
  DEFENCE_ID,
  DEFENCE_NAME,
  [...(DEPARTMENTS_BY_MINISTRY[DEFENCE_ID] ?? []), ...(EXTRA_NODES[DEFENCE_ID] ?? [])],
)
MINISTER_NODES.push({
  id: DEFENCE_ID,
  title: DEFENCE_NAME,
  titleNe: MINISTRY_BY_NAME[DEFENCE_NAME].titleNe,
  romanNe: MINISTRY_BY_NAME[DEFENCE_NAME].romanNe,
  kind: 'Ministry',
  branch: 'executive',
  tier: 'national',
  address: 'Singha Durbar, Kathmandu',
  website: 'https://mod.gov.np',
  summary:
    'The Prime Minister also holds the Defence portfolio. The ministry oversees the Nepal Army, national defence policy and related agencies under the federal government.',
  article: 'Constitution Part 7',
  holders: [
    {
      name: PRIME_MINISTER.name,
      role: `Minister of Defence, also Prime Minister since ${PRIME_MINISTER.tookOffice}`,
      href: `/leadership/${PRIME_MINISTER.leaderId}`,
    },
  ],
  links: [
    { label: 'Ministry reference', href: PORTFOLIO_SOURCES[DEFENCE_ID] },
    { label: `${PRIME_MINISTER.name} profile`, href: `/leadership/${PRIME_MINISTER.leaderId}` },
    { label: 'Council of Ministers on /nepal', href: '/nepal' },
  ],
})

for (const member of MINISTERS) {
  const id = getMinistryNodeId(member.ministry)
  MINISTRY_IDS.push(id)
  MINISTRY_CHILDREN[id] = buildDepartmentTree(
    id,
    member.ministry,
    [...(DEPARTMENTS_BY_MINISTRY[id] ?? []), ...(EXTRA_NODES[id] ?? [])],
  )
  MINISTER_NODES.push({
    id,
    title: member.ministry,
    titleNe: MINISTRY_BY_NAME[member.ministry]?.titleNe,
    romanNe: MINISTRY_BY_NAME[member.ministry]?.romanNe,
    kind: 'Ministry',
    branch: 'executive',
    tier: 'national',
    address: 'Singha Durbar, Kathmandu',
    summary: `${member.name} heads the ${member.ministry}. ${PORTFOLIO_CHANGES[id] ?? 'The chart groups departments and related institutions by portfolio.'} Statutory bodies retain their own legal powers.`,
    article: 'Constitution Part 7',
    holders: [
      {
        name: member.name,
        role: `${member.portfolio} since ${member.tookOffice}`,
        href: `/leadership/${member.leaderId}`,
      },
    ],
    links: [
      { label: 'Ministry reference', href: PORTFOLIO_SOURCES[id] },
      { label: `${member.name} profile`, href: `/leadership/${member.leaderId}` },
      { label: 'Ministries and agencies', href: '/agencies' },
      { label: 'Council of Ministers on /nepal', href: '/nepal' },
    ],
  })
}

const LIST_ROWS: OrgNode[] = [
  ...MINISTER_NODES,
  ...DEPARTMENT_NODES,
  {
    id: 'regional-broadcasting', title: 'Provincial Broadcasting Offices', titleNe: 'प्रादेशिक प्रसारण कार्यालयहरू',
    branch: 'executive', tier: 'provincial', kind: 'Radio Nepal network',
    summary: 'Radio Nepal operates provincial broadcasting offices in all seven provinces within Public Service Broadcasting Nepal.',
    links: [{ label: 'Radio Nepal network overview', href: 'https://psbnepal.gov.np/%E0%A4%B8%E0%A4%82%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A5%87%E0%A4%AA%E0%A4%AE%E0%A4%BE-%E0%A4%B0%E0%A5%87%E0%A4%A1%E0%A4%BF%E0%A4%AF%E0%A5%8B-%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2/' }],
  },
  {
    id: 'constitution',
    title: 'Constitution of Nepal',
    titleNe: 'नेपालको संविधान',
    romanNe: 'Nepalko Samvidhan',
    branch: 'state',
    tier: 'national',
    kind: 'Supreme law',
    summary:
      'The Constitution divides state power among the federal, provincial and local levels. The legislature passes laws and authorizes spending, the executive administers public resources and the judiciary decides cases independently. Lines show constitutional relationships and organizational groupings. They do not rank the branches by power.',
    article: 'Constitution Arts 1, 56–57, 75, 83, 116–120 & 126',
    stats: [
      { label: 'Branches', value: '3' },
      { label: 'Government levels', value: '3' },
    ],
    links: [{ label: 'Constitution of Nepal', href: CONSTITUTION_READER }],
  },
  {
    id: 'state-people',
    title: 'We, the People of Nepal',
    titleNe: 'हामी नेपाली जनता',
    branch: 'state',
    tier: 'national',
    kind: 'Sovereign authority',
    article: 'Constitution Arts 2 & 56',
    summary:
      'Sovereignty belongs to the people of Nepal. The three levels of government are federal, provincial and local. District coordination appears separately here to help locate offices serving each district.',
    stats: [
      { label: 'Branches', value: '3' },
      { label: 'Provinces', value: '7' },
      { label: 'Districts', value: '77' },
      { label: 'Local units', value: '753' },
    ],
    links: [
      { label: 'Constitution of Nepal', href: CONSTITUTION_READER },
      { label: 'Places of Nepal', href: '/places' },
    ],
  },
  {
    id: 'executive',
    title: 'Executive',
    titleNe: 'कार्यपालिका',
    branch: 'executive',
    tier: 'national',
    kind: 'State branch',
    summary:
      'The numbers mark federal, provincial and local levels. Each has its own constitutional powers. Schedules 5–9 divide exclusive and shared responsibilities. Article 232 requires cooperation, coexistence and coordination.',
    article: 'Constitution Arts 56–57, 75, 162, 214 & 232 · Schedules 5–9',
    links: [{ label: 'Council of Ministers on /nepal', href: '/nepal' }],
  },
  {
    id: 'federal-executive',
    title: 'Federal Executive',
    titleNe: 'संघीय कार्यपालिका',
    branch: 'executive',
    tier: 'national',
    rank: 1,
    kind: 'Federal tier',
    summary:
      'The President heads the state. The Vice President acts during a presidential absence or vacancy. P1–P3 show ceremonial order. The President appoints the Prime Minister under Article 76. The Council of Ministers exercises federal executive power under Article 75.',
    article: 'Constitution Part 6 & Part 7 (Arts 61–82)',
    links: [{ label: 'Council of Ministers on /nepal', href: '/nepal' }],
  },
  {
    id: 'president',
    title: 'President',
    titleNe: 'राष्ट्रपति',
    romanNe: 'Rashtrapati',
    branch: 'executive',
    tier: 'national',
    kind: 'Head of State',
    summary:
      'The President is head of state and supreme commander of the Nepal Army. The President normally acts on cabinet advice under Article 66. The separately elected Vice President acts during a presidential absence or vacancy. The President appoints the Prime Minister under Article 76. The Prime Minister leads the cabinet and must retain the confidence of the House.',
    article: 'Constitution Arts 61–76 & 267',
    holders: [{ name: 'Ram Chandra Paudel', role: 'President since 13 March 2023' }],
    duties: [
      'Appoint the Prime Minister who commands the confidence of the House of Representatives',
      'Appoint Chiefs of Province, Supreme Court judges and constitutional office holders on recommendation',
      'Assent to bills passed by Federal Parliament and issue ordinances',
      'Appoint or remove the Chief of Army Staff on the recommendation of the Council of Ministers under Article 267(5)',
      'Serve as supreme commander of the Nepal Army within the mobilization process in Article 267',
    ],
    stats: [{ label: 'Term', value: '5 years' }],
    links: [{ label: 'Federal and provincial leaders', href: '/leadership' }],
  },
  {
    id: 'vice-president',
    title: 'Vice President',
    titleNe: 'उपराष्ट्रपति',
    branch: 'executive',
    tier: 'national',
    kind: 'Acts for President',
    summary:
      'Elected separately by the same electoral college as the President. The Vice President performs presidential functions when the President is absent or the office is vacant.',
    article: 'Constitution Part 6, Arts 67–70',
    holders: [{ name: 'Ram Sahaya Prasad Yadav', role: 'Vice President since 20 March 2023' }],
    stats: [{ label: 'Term', value: '5 years' }],
  },
  {
    id: 'pm',
    title: 'Prime Minister',
    titleNe: 'प्रधानमन्त्री',
    branch: 'executive',
    tier: 'national',
    kind: 'Heads cabinet',
    summary:
      'Head of government and chair of the Council of Ministers, in which federal executive power is vested. The President appoints the Prime Minister through the process in Article 76. The House of Representatives determines whether the government has its confidence.',
    article: 'Constitution Part 7, Arts 74–82',
    holders: [
      {
        name: 'Balendra Shah',
        role: 'Prime Minister since 27 March 2026, also Minister of Defence',
        href: `/leadership/${PRIME_MINISTER.leaderId}`,
      },
    ],
    duties: [
      'Lead the Council of Ministers and allocate portfolios among ministers',
      'Lead the cabinet in administering federal programmes within budgets authorized by Parliament',
      'Chair the National Security Council and Constitutional Council',
      'Represent the Government of Nepal domestically and internationally',
    ],
    stats: [
      { label: 'Ministries excluding the PM’s office', value: String(MINISTRY_IDS.length - 1) },
      { label: 'Council', value: `PM + ${MINISTERS.length} ministers` },
    ],
    links: [
      { label: 'Prime Minister profile', href: `/leadership/${PRIME_MINISTER.leaderId}` },
      { label: 'Council of Ministers', href: '/nepal' },
    ],
  },
  {
    id: 'legislature',
    title: 'Legislature',
    titleNe: 'व्यवस्थापिका',
    branch: 'legislature',
    tier: 'national',
    kind: 'State branch',
    summary:
      'Federal Parliament is bicameral: the House of Representatives and the National Assembly. Each of the seven provinces also has a unicameral Provincial Assembly, and each local unit has a Municipal or Village Assembly.',
    article: 'Constitution Part 8 (Federal Parliament), Part 14 (Provincial Legislature), Part 18 (Local Legislature)',
    links: [{ label: 'Bills before Parliament', href: '/bills' }],
  },
  {
    id: 'parliament',
    title: 'Federal Parliament',
    titleNe: 'संघीय संसद',
    branch: 'legislature',
    tier: 'national',
    rank: 1,
    kind: 'Federal tier',
    summary:
      'Bicameral federal legislature made up of the House of Representatives and the National Assembly. Parliament authorizes federal spending through appropriation laws. The two houses normally consider bills before presidential authentication. For money bills, the National Assembly has 15 days to return suggestions. The House can proceed without its approval.',
    article: 'Constitution Parts 8–10, Arts 83, 110–113 & 116–120',
    stats: [
      { label: 'Chambers', value: '2' },
      { label: 'Total seats', value: '334' },
    ],
    links: [
      { label: 'Track bills in Parliament', href: '/bills' },
      { label: 'Federal leaders', href: '/leadership?tier=federal&chamber=all' },
    ],
  },
  {
    id: 'hor',
    title: 'House of Representatives',
    titleNe: 'प्रतिनिधि सभा',
    branch: 'legislature',
    tier: 'national',
    kind: 'Lower house · 275',
    summary:
      'Voters elect 165 members in single-member constituencies and 110 through proportional representation. The normal term is five years. The Prime Minister must retain the confidence of this House.',
    article: 'Constitution Part 8, Arts 84–85 & 100',
    holders: [
      { name: 'Dol Prasad Aryal', role: 'Speaker since 5 April 2026' },
      { name: 'Ruby Kumari Thakur', role: 'Deputy Speaker since 10 April 2026' },
    ],
    duties: [
      'Elect the Speaker and Deputy Speaker and vote on confidence in the Prime Minister',
      'Pass the budget, money bills and ordinary legislation',
      'Hold the Council of Ministers to account through questions, motions and confidence votes',
    ],
    stats: [
      { label: 'Members', value: '275' },
      { label: 'FPTP seats', value: '165' },
      { label: 'Proportional seats', value: '110' },
    ],
    links: [
      { label: 'House members', href: '/leadership?tier=federal&chamber=hor' },
      { label: 'Bills', href: '/bills' },
    ],
  },
  {
    id: 'na',
    title: 'National Assembly',
    titleNe: 'राष्ट्रिय सभा',
    branch: 'legislature',
    tier: 'national',
    kind: 'Upper house · 59',
    summary:
      'The upper house is a permanent chamber: 56 members are elected by an electoral college in the provinces and 3 are nominated by the President on the recommendation of the Government of Nepal. One third of members turn over every two years, so each member serves a six-year term.',
    article: 'Constitution Part 8, Art. 86',
    holders: [
      { name: 'Narayan Prasad Dahal', role: 'Chairperson since 12 March 2024' },
      { name: 'Lila Kumari Bhandari', role: 'Deputy Chairperson since 6 April 2026' },
    ],
    duties: [
      'Review bills passed by the House and propose amendments',
      'Represent provincial and minority interests in federal lawmaking',
      'Perform oversight of the government alongside the House',
    ],
    stats: [
      { label: 'Members', value: '59' },
      { label: 'Elected', value: '56 (8 per province)' },
      { label: 'Nominated', value: '3' },
    ],
    links: [{ label: 'National Assembly members', href: '/leadership?tier=federal&chamber=na' }],
  },
  {
    id: 'judiciary',
    title: 'Judiciary',
    titleNe: 'न्यायपालिका',
    branch: 'judiciary',
    tier: 'national',
    kind: 'State branch',
    summary:
      'The ordinary courts are the Supreme Court, High Courts and District Courts. Local Judicial Committees settle specified disputes under Article 217. District Courts hear appeals from their decisions.',
    article: 'Constitution Part 11',
  },
  {
    id: 'supreme-court',
    title: 'Supreme Court',
    titleNe: 'सर्वोच्च अदालत',
    branch: 'judiciary',
    tier: 'national',
    rank: 1,
    kind: 'Apex court',
    summary:
      'The highest court of Nepal and guardian of the Constitution. The Chief Justice is appointed by the President on the recommendation of the Constitutional Council and heads the judiciary, exercising supervisory and appellate authority over the High Courts and District Courts.',
    article: 'Constitution Part 11, Arts 126–138',
    holders: [{ name: 'Manoj Kumar Sharma', role: 'Chief Justice since 19 May 2026' }],
    duties: [
      'Hear final appeals from High Courts in civil, criminal and constitutional matters',
      'Issue extraordinary writs such as habeas corpus, mandamus and certiorari',
      'Review the constitutionality of federal and provincial laws',
      'Supervise and inspect the High Courts, District Courts and specialised tribunals',
    ],
    links: [{ label: 'Healthcare and civic data', href: '/economy' }],
  },
  {
    id: 'high-courts',
    title: 'High Courts',
    titleNe: 'उच्च अदालत',
    branch: 'judiciary',
    tier: 'provincial',
    rank: 2,
    kind: 'Provincial courts',
    summary:
      'One High Court in each of the seven provinces, directly under the Supreme Court. High Courts hear appeals from District Courts, issue writs within the province, and supervise District Courts and judicial bodies in their jurisdiction.',
    article: 'Constitution Part 11, Arts 139–147',
    stats: [
      { label: 'High Courts', value: '7' },
      { label: 'Benches', value: '11 additional / extended' },
    ],
    duties: [
      'Hear appeals from District Courts and specialised tribunals in the province',
      'Issue orders and writs within provincial jurisdiction',
      'Supervise and inspect District Courts in the province',
    ],
    links: [{ label: 'Provincial profiles', href: '/places' }],
  },
  {
    id: 'district-courts',
    title: 'District Courts',
    titleNe: 'जिल्ला अदालत',
    branch: 'judiciary',
    tier: 'district',
    rank: 3,
    kind: 'Trial courts',
    summary:
      'One District Court in each of the 77 districts, operating under the appellate and supervisory jurisdiction of the provincial High Court. Hears first-instance civil and criminal cases and hears appeals from local Judicial Committees.',
    article: 'Constitution Part 11, Arts 148–151',
    stats: [{ label: 'District Courts', value: '77' }],
    duties: [
      'Try first-instance civil, criminal and family cases in the district',
      'Hear appeals against decisions made by local Judicial Committees',
      'Execute court decrees and supervise local mediation',
    ],
    links: [{ label: 'Districts of Nepal', href: '/places' }],
  },
  {
    id: 'council-of-ministers',
    title: 'Council of Ministers', titleNe: 'मन्त्रिपरिषद्', romanNe: 'Mantriparishad',
    branch: 'executive', tier: 'national', kind: 'Federal cabinet',
    summary: 'The Prime Minister chairs the federal cabinet. The President appoints ministers on the recommendation of the Prime Minister. The constitutional limit of 25 includes the Prime Minister. The cabinet is collectively accountable to the Federal Parliament.',
    article: 'Constitution Arts 75–76',
    links: [{ label: 'Cabinet members', href: '/nepal' }],
  },
  {
    id: 'district-assembly',
    title: 'District Assembly', titleNe: 'जिल्ला सभा', romanNe: 'Jilla Sabha',
    branch: 'state', tier: 'district', kind: 'Local coordination',
    summary: 'The mayors, deputy mayors, rural chairpersons and vice-chairpersons in each district form its District Assembly. The assembly elects the District Coordination Committee.',
    article: 'Constitution Arts 56(4) & 220',
  },
  {
    id: 'chief-attorney',
    title: 'Chief Attorney', titleNe: 'मुख्य न्यायाधिवक्ता', romanNe: 'Mukhya Nyayadhivakta',
    branch: 'executive', tier: 'provincial', kind: 'Provincial legal adviser',
    summary: 'Each province has a Chief Attorney who advises the provincial government and is subordinate to the Attorney General. The Chief of Province appoints the Chief Attorney on the recommendation of the Chief Minister.',
    article: 'Constitution Art. 160',
  },
  {
    id: 'judicial-service-commission',
    title: 'Judicial Service Commission', titleNe: 'न्याय सेवा आयोग', romanNe: 'Nyaya Sewa Aayog',
    branch: 'judiciary', tier: 'national', kind: 'Judicial service',
    summary: 'Chaired by the Chief Justice, the commission recommends appointments, transfers, promotions and disciplinary actions for gazetted federal judicial service officers. It also conducts competitive examinations for District Judge posts.',
    article: 'Constitution Arts 149 & 154',
  },
  {
    id: 'judicial-council',
    title: 'Judicial Council',
    titleNe: 'न्याय परिषद्',
    branch: 'judiciary',
    tier: 'national',
    kind: 'Judicial appointments',
    summary:
      'A constitutional body chaired by the Chief Justice that recommends the appointment of Supreme Court judges, the transfer of High Court judges and disciplinary action against judges.',
    article: 'Constitution Part 11, Art. 153',
    links: [{ label: 'Supreme Court', href: 'https://supremecourt.gov.np/' }],
  },
  {
    id: 'constitutional',
    title: 'Constitutional bodies',
    titleNe: 'संवैधानिक निकाय',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Independent oversight',
    summary:
      'Independent commissions and offices created by the Constitution to check the three branches, run elections, audit public spending and protect fundamental rights.',
    article: 'Constitution Parts 21–27 and Art. 306',
    links: [{ label: 'Independent agencies directory', href: '/agencies' }],
  },
  {
    id: 'election-commission',
    title: 'Election Commission',
    titleNe: 'निर्वाचन आयोग',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional body',
    summary:
      'Conducts federal, provincial and local elections, maintains the voter roll, registers political parties and monitors election spending. Led by the Chief Election Commissioner with four other commissioners.',
    article: 'Constitution Part 24, Arts 245–247',
    links: [
      { label: 'Political parties', href: '/parties' },
      { label: 'Elected leaders', href: '/leadership' },
    ],
  },
  {
    id: 'ciaa',
    title: 'Commission for the Investigation of Abuse of Authority',
    titleNe: 'अख्तियार दुरुपयोग अनुसन्धान आयोग',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional body',
    summary:
      'The anti-corruption authority, known as the CIAA or Akhtiyar. It investigates abuse of authority and corruption by officials, may prosecute cases before the special court and performs preventive oversight of public spending.',
    article: 'Constitution Part 21, Arts 238–239',
    links: [{ label: 'Procurement records', href: '/procurement' }],
  },
  {
    id: 'auditor-general',
    title: 'Auditor General',
    titleNe: 'महालेखापरीक्षक',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional office',
    summary:
      'Audits all federal, provincial and local government offices, state enterprises and institutions that receive public funds, and reports findings to the President and Parliament.',
    article: 'Constitution Part 22, Arts 240–241',
    links: [
      { label: 'Economy and public finance', href: '/economy' },
      { label: 'Company finances', href: '/companies' },
    ],
  },
  {
    id: 'public-service-commission',
    title: 'Public Service Commission',
    titleNe: 'लोक सेवा आयोग',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional body',
    summary:
      'Conducts competitive examinations and recommends candidates for the federal civil service, oversees provincial and local public service commissions and advises on civil service law and promotion standards.',
    article: 'Constitution Part 23, Arts 242–243',
    links: [{ label: 'Government agencies', href: '/agencies' }],
  },
  {
    id: 'human-rights-commission',
    title: 'National Human Rights Commission',
    titleNe: 'राष्ट्रिय मानव अधिकार आयोग',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional body',
    summary:
      'Monitors the protection of fundamental rights, inquires into rights violations and makes recommendations to the government, courts and Parliament.',
    article: 'Constitution Part 25, Arts 248–249',
    links: [{ label: 'Live hazards and incidents', href: '/disasters' }],
  },
  {
    id: 'fiscal-commission',
    title: 'National Natural Resources and Fiscal Commission',
    titleNe: 'राष्ट्रिय प्राकृतिक स्रोत तथा वित्त आयोग',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional body',
    summary:
      'Advises on the division of natural resource revenue and recommends fiscal equalisation and conditional grants among the federal, provincial and local tiers.',
    article: 'Constitution Part 26, Arts 250–251',
    links: [{ label: 'Economy indicators', href: '/economy' }],
  },
  {
    id: 'attorney-general',
    title: 'Attorney General',
    titleNe: 'महान्यायाधिवक्ता',
    branch: 'executive',
    tier: 'national',
    kind: 'Constitutional office',
    summary:
      'The President appoints the Attorney General on the recommendation of the Prime Minister. The Attorney General is the chief legal adviser to the Government of Nepal and represents it in legal proceedings.',
    article: 'Constitution Part 12, Arts 157–159',
  },
  {
    id: 'national-commissions',
    title: 'National rights commissions',
    titleNe: 'राष्ट्रिय आयोगहरू',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Part 27 commissions',
    summary:
      'Specialised constitutional commissions monitor and promote the rights of women, Dalits, indigenous nationalities, Madheshis, Tharus, Muslims, persons with disabilities and other inclusion groups.',
    article: 'Constitution Part 27, Arts 252–265',
  },
  {
    id: 'federal-government',
    title: 'Federal level',
    titleNe: 'संघीय तह',
    branch: 'state',
    tier: 'national',
    rank: 1,
    kind: 'Federal tier',
    summary:
      'This group shows institutions with national jurisdiction. Parliament makes federal laws and authorizes spending. The cabinet directs federal administration. The courts exercise independent judicial power.',
    article: 'Constitution Parts 5 to 11',
    links: [{ label: 'Nepal country page', href: '/nepal' }],
  },
  {
    id: 'provincial-government',
    title: 'Provincial level',
    titleNe: 'प्रादेशिक तह',
    branch: 'state',
    tier: 'provincial',
    rank: 2,
    kind: 'Provincial tier',
    summary:
      'Seven provinces exercise powers listed in the Constitution through an elected Provincial Assembly and a Council of Ministers led by the Chief Minister. The Chief of Province represents the federal government. The High Court serves the province within the national judiciary.',
    article: 'Constitution Parts 13–16',
    stats: [
      { label: 'Provinces', value: '7' },
      { label: 'Assembly seats', value: String(PROVINCE_TOTAL_SEATS) },
    ],
    holders: PROVINCE_ROWS.map(row => ({
      name: `${row.province}: ${row.cm}`,
      role: `Chief Minister · Chief of Province ${row.governor}${row.governorNote ? " (additional charge)" : ""}`,
      href: `/provinces/${row.slug}`,
    })),
    links: [
      { label: 'Provincial profiles', href: '/places' },
      { label: 'Provincial assembly members', href: '/leadership?tier=provincial' },
    ],
  },
  {
    id: 'provincial-executive',
    title: 'Provincial Executive',
    titleNe: 'प्रदेश कार्यपालिका',
    branch: 'executive',
    tier: 'provincial',
    rank: 2,
    kind: 'Provincial tier',
    summary:
      'Executive power in each of the seven provinces is vested in the Provincial Council of Ministers led by the Chief Minister, while the Chief of Province represents the federal government.',
    article: 'Constitution Part 13, Arts 162–174',
    stats: [{ label: 'Provinces', value: '7' }],
    links: [{ label: 'Provincial profiles', href: '/provinces' }],
  },
  {
    id: 'governor',
    title: 'Chief of Province',
    titleNe: 'प्रदेश प्रमुख',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Provincial Head',
    summary:
      'The President appoints a federal representative in each province. The Chief of Province normally acts on the recommendation and consent of the provincial cabinet. Article 168 governs the appointment of the Chief Minister.',
    article: 'Constitution Part 13, Arts 163–168',
    holders: PROVINCE_ROWS.map(row => ({
      name: row.governor,
      role: row.governorNote ? `${row.province} (${row.governorNote.toLowerCase()})` : row.province,
      href: `/provinces/${row.slug}`,
    })),
    duties: [
      'Appoint the Chief Minister who commands confidence in the Provincial Assembly',
      'Summon and prorogue the Provincial Assembly under Article 183',
      'Assent to provincial bills and issue provincial ordinances',
    ],
    links: [{ label: 'Provincial profiles', href: '/places' }],
  },
  {
    id: 'chief-minister',
    title: 'Chief Minister',
    titleNe: 'प्रदेशका मुख्यमन्त्री',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Head of Provincial Govt',
    summary:
      'The Chief of Province appoints the Chief Minister under Article 168. The Chief Minister chairs the provincial cabinet and must retain the confidence of the Provincial Assembly.',
    article: 'Constitution Part 13, Arts 168–169',
    holders: PROVINCE_ROWS.map(row => ({
      name: row.cm,
      role: `Chief Minister, ${row.province}`,
      href: `/provinces/${row.slug}`,
    })),
    duties: [
      'Lead the provincial Council of Ministers and allocate provincial portfolios',
      'Direct provincial ministries, budget and development plans',
      'Coordinate with the federal government and local units in the province',
    ],
    links: [
      { label: 'Provincial profiles', href: '/places' },
      { label: 'Provincial assembly members', href: '/leadership?tier=provincial' },
    ],
  },
  {
    id: 'provincial-ministry',
    title: 'Provincial Council of Ministers',
    titleNe: 'प्रदेश मन्त्रिपरिषद्',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Provincial cabinet',
    summary:
      'Each province sets its own portfolios. The cabinet, including the Chief Minister, may have at most 20% as many members as the Provincial Assembly. One minister can hold several portfolios. Expand the provinces to see their ministries.',
    article: 'Constitution Part 13, Art. 168(9)',
    links: [{ label: 'Provincial government offices', href: '/agencies' }],
  },
  {
    id: 'province-services',
    title: 'Provincial service offices',
    titleNe: 'प्रदेश अन्तर्गतका कार्यालयहरू',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Examples',
    summary: 'Provinces organise field services through their own ministries and directorates. These examples show how services are delivered. Office names and reporting lines vary by province.',
    links: [
      { label: 'Health Directorate, Gandaki', href: 'https://www.hd.gandaki.gov.np/pages/about-us' },
      { label: 'Transport Management Office, Kathmandu', href: 'https://ktmveh.dotm.gov.np/' },
      { label: 'Agriculture Knowledge Centre, Gorkha', href: 'https://gorkha.akc.gov.np/sites/default/files/2023-01/Brochure_Color.pdf' },
      { label: 'Veterinary Hospital and Livestock Services, Syangja', href: 'https://vhlsecsyangja.gandaki.gov.np/pages/2/70332091' },
      { label: 'Division Forest Office, Kaski', href: 'https://dfokaski.gov.np/pages/organogram' },
    ],
  },
  {
    id: 'provincial-assembly',
    title: 'Provincial Assembly',
    titleNe: 'प्रदेश सभा',
    branch: 'legislature',
    tier: 'provincial',
    rank: 2,
    kind: 'Provincial tier',
    summary:
      'Each province has a unicameral assembly elected for five years through a mixed system of first-past-the-post and proportional representation. The assembly legislates on provincial matters, approves budgets and holds the provincial cabinet to account.',
    article: 'Constitution Part 14, Arts 175–196',
    holders: PROVINCE_ROWS.map(row => ({
      name: row.speaker ?? 'Successor unconfirmed',
      role: `Speaker, ${row.province} Provincial Assembly (${row.seats} seats)`,
      href: `/provinces/${row.slug}`,
    })),
    stats: [
      { label: 'Assemblies', value: '7' },
      { label: 'Total members', value: String(PROVINCE_TOTAL_SEATS) },
      { label: 'Largest', value: 'Bagmati, 110 seats' },
      { label: 'Smallest', value: 'Karnali, 40 seats' },
    ],
    links: [
      { label: 'Provincial assembly members', href: '/leadership?tier=provincial' },
      { label: 'Provincial profiles', href: '/places' },
    ],
  },
  {
    id: 'district-government',
    title: 'District coordination',
    titleNe: 'जिल्ला समन्वय',
    branch: 'state',
    tier: 'district',
    kind: 'District coordination',
    summary:
      'Districts are administrative and coordination areas. District Assemblies form part of local government under Article 56(4). This group also shows courts and field offices operating in the same area, each with its own authority.',
    article: 'Constitution Arts 56(4) & 220',
    stats: [
      { label: 'Districts', value: '77' },
      { label: 'District Courts', value: '77' },
      { label: 'District Coordination Committees', value: '77' },
    ],
    links: [
      { label: 'Browse all district profiles', href: '/places' },
      { label: 'District-level agencies', href: '/agencies?level=district' },
    ],
  },
  {
    id: 'dao',
    title: 'District Administration Office',
    titleNe: 'जिल्ला प्रशासन कार्यालय',
    branch: 'executive',
    tier: 'district',
    kind: 'Federal field office',
    summary:
      'Headed by the Chief District Officer (CDO), who is appointed by the federal Ministry of Home Affairs. The office maintains law and order, coordinates disaster response, enforces government directives and brings federal, provincial and local agencies together in the district.',
    holders: [{ name: 'Chief District Officer (CDO)', role: 'Head of the District Administration Office in each of the 77 districts' }],
    duties: [
      'Maintain law and order with the District Police Office and local administration',
      'Coordinate disaster preparedness, rescue and relief across the district',
      'Provide citizenship, recommendation and other district administrative services',
      'Coordinate between federal, provincial and local offices in the district',
    ],
    links: [
      { label: 'Agencies in the district', href: '/agencies' },
      { label: 'Districts of Nepal', href: '/places' },
    ],
  },
  {
    id: 'dcc',
    title: 'District Coordination Committee',
    titleNe: 'जिल्ला समन्वय समिति',
    branch: 'state',
    tier: 'district',
    kind: 'Coordination committee',
    summary:
      'The District Assembly elects up to nine members from eligible local assembly members for five years. They include a chief, deputy chief, at least three women and at least one Dalit or minority member. The committee carries out the functions of the District Assembly.',
    article: 'Constitution Art. 220',
    duties: [
      'Coordinate municipalities and rural municipalities within the district',
      'Monitor and review district-level development plans and projects',
      'Coordinate between local units and provincial or federal agencies',
    ],
    links: [{ label: 'Districts and local units', href: '/places' }],
  },
  {
    id: 'district-offices',
    title: 'District offices and agencies',
    titleNe: 'जिल्ला कार्यालयहरू',
    branch: 'executive',
    tier: 'district',
    kind: 'Field offices',
    summary:
      'Line offices deliver services at district level: District Police Office, District Treasury Controller Office, Land Revenue Office, Health Office, Education Development and Coordination Unit, Agriculture Knowledge Centre and divisions of federal and provincial ministries.',
    links: [
      { label: 'Browse district profiles', href: '/places' },
      { label: 'Government agencies directory', href: '/agencies' },
      { label: 'Live incidents and hazards', href: '/disasters' },
    ],
  },
  {
    id: 'local-government',
    title: 'Local level',
    titleNe: 'स्थानीय तह',
    branch: 'state',
    tier: 'local',
    rank: 3,
    kind: 'Local tier',
    summary:
      'The third tier of government: 753 local units made up of 6 metropolitan cities, 11 sub-metropolitan cities, 276 municipalities and 460 rural municipalities. Each has an elected executive, an assembly, a Judicial Committee and ward committees.',
    article: 'Constitution Part 17 (Local Executive) and Part 18 (Local Legislature)',
    stats: [
      { label: 'Local units', value: '753' },
      { label: 'Metropolitan cities', value: '6' },
      { label: 'Sub-metropolitan cities', value: '11' },
      { label: 'Municipalities', value: '276' },
      { label: 'Rural municipalities', value: '460' },
    ],
    links: [
      { label: 'All local leaders', href: '/leadership?tier=local' },
      { label: 'Local units directory', href: '/places' },
    ],
  },
  {
    id: 'local-executive-tier',
    title: 'Local Executive',
    titleNe: 'स्थानीय कार्यपालिका',
    branch: 'executive',
    tier: 'local',
    rank: 3,
    kind: 'Local tier',
    summary:
      'Local executive power across Nepal’s 753 local units is exercised by each Municipal Executive or Village Executive, led by an elected Mayor or Chairperson.',
    article: 'Constitution Part 17, Arts 214–220',
    stats: [{ label: 'Local units', value: '753' }],
    links: [{ label: 'Local units directory', href: '/places' }],
  },
  {
    id: 'local-executive',
    title: 'Mayor or Chairperson',
    titleNe: 'नगर प्रमुख / गाउँपालिका अध्यक्ष',
    branch: 'executive',
    tier: 'local',
    kind: 'Local executive head',
    summary:
      'Directly elected head of a local unit for five years: Mayor in metropolitan, sub-metropolitan cities and municipalities, Chairperson in rural municipalities. Leads the Municipal or Village Executive and is supported by a Deputy Mayor or Vice-chairperson.',
    article: 'Constitution Part 17, Arts 215–216',
    holders: [
      { name: 'Mayor', role: 'Head of a metropolitan, sub-metropolitan city or municipality' },
      { name: 'Chairperson', role: 'Head of a rural municipality' },
      { name: 'Deputy Mayor / Vice-chairperson', role: 'Deputy to the head and chair of the Judicial Committee' },
    ],
    duties: [
      'Implement federal, provincial and local laws and plans',
      'Prepare and present the local budget to the assembly',
      'Deliver local services and oversee administrative sections and ward offices',
      'Coordinate with the District Coordination Committee and provincial government',
    ],
    stats: [
      { label: 'Elected heads', value: '753' },
      { label: 'Term', value: '5 years' },
    ],
    links: [
      { label: 'Mayors, chairs and deputies', href: '/leadership?tier=local&office=executive' },
      { label: 'Local units', href: '/places' },
    ],
  },
  {
    id: 'local-assembly',
    title: 'Municipal / Village Assembly',
    titleNe: 'नगर सभा / गाउँ सभा',
    branch: 'legislature',
    tier: 'local',
    rank: 3,
    kind: 'Local tier',
    summary:
      'The local legislature in every local unit. It is made up of the Mayor or Chairperson, the Deputy Mayor or Vice-chairperson, ward chairpersons and ward members, and approves local budgets, taxes, plans and bylaws.',
    article: 'Constitution Part 18, Arts 221–227',
    duties: [
      'Approve the annual local budget and revenue measures',
      'Enact local bylaws and approve development plans',
      'Monitor the local executive and ward committees',
    ],
    stats: [{ label: 'Assemblies', value: '753' }],
    links: [
      { label: 'Local leaders', href: '/leadership?tier=local' },
      { label: 'Local units', href: '/places' },
    ],
  },
  {
    id: 'ward-committee',
    title: 'Ward Committee and Ward Office',
    titleNe: 'वडा समिति र वडा कार्यालय',
    branch: 'executive',
    tier: 'local',
    kind: 'Ward unit',
    summary:
      'The ward is the smallest elected unit. Voters elect a Ward Chairperson and four ward members; the committee works within the local assembly, while the Ward Office is the front desk for local services such as recommendations, registrations and certificates.',
    article: 'Constitution Part 18, Arts 222(4) & 223(4)',
    holders: [
      { name: 'Ward Chairperson', role: 'Elected head of the ward committee and member of the local assembly' },
      { name: 'Ward members', role: 'Four elected members per ward' },
    ],
    duties: [
      'Represent ward residents in the Municipal or Village Assembly',
      'Recommend and verify local services, schemes and beneficiary lists',
      'Coordinate sanitation, local infrastructure and community mediation',
    ],
    links: [
      { label: 'Ward chairpersons', href: '/leadership?tier=local&office=ward-chair' },
      { label: 'Ward members', href: '/leadership?tier=local&office=ward-member' },
    ],
  },
  {
    id: 'judicial-committee',
    title: 'Judicial Committee',
    titleNe: 'न्यायिक समिति',
    branch: 'judiciary',
    tier: 'local',
    kind: 'Local disputes',
    summary:
      'This local body settles disputes within its statutory jurisdiction. It belongs to local government under Part 17 and sits outside the three court levels. Each municipality or rural municipality has a three-member committee. The Deputy Mayor or rural Vice-Chairperson coordinates it. The local assembly elects two of its members to serve alongside the coordinator.',
    article: 'Constitution Art. 217 & Local Government Operation Act',
    duties: [
      'Mediate and settle minor local boundary, family and neighbourhood disputes',
      'Encourage compromise between parties before formal litigation',
      'Decisions are appealable to the respective District Court',
    ],
    links: [{ label: 'Local leaders', href: '/leadership?tier=local' }],
  },
  {
    id: 'local-offices',
    title: 'Local administration and services',
    titleNe: 'स्थानीय प्रशासन र सेवा',
    branch: 'executive',
    tier: 'local',
    kind: 'Municipal services',
    summary:
      'Local units run administrative sections for education, health, drinking water and sanitation, agriculture, social security, land, planning and disaster management. Ward offices are the first point of contact for residents.',
    links: [
      { label: 'Browse provinces and local units', href: '/places' },
      { label: 'Local government agencies', href: '/agencies' },
      { label: 'Weather and environment', href: '/environment' },
    ],
  },
  // Constitutional & National Councils
  {
    id: 'constitutional-council',
    title: 'Constitutional Council',
    titleNe: 'संवैधानिक परिषद्',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Apex council',
    article: 'Constitution Art. 284',
    summary:
      'Chaired by the Prime Minister with the Chief Justice, Speaker, National Assembly Chairperson, Leader of the Opposition, and Deputy Speaker. Recommends appointments to constitutional bodies. When recommending a Chief Justice, the council includes the Minister for Law and Justice under Article 284(2).',
    holders: [
      { name: PRIME_MINISTER.name, role: 'Chairperson (Prime Minister)', href: `/leadership/${PRIME_MINISTER.leaderId}` },
      { name: 'Manoj Kumar Sharma', role: 'Member (Chief Justice)' },
      { name: 'Dol Prasad Aryal', role: 'Member (Speaker of the House)' },
      { name: 'Narayan Prasad Dahal', role: 'Member (Chairperson, National Assembly)' },
    ],
  },
  {
    id: 'national-security-council',
    title: 'National Security Council',
    titleNe: 'राष्ट्रिय सुरक्षा परिषद्',
    branch: 'executive',
    tier: 'national',
    kind: 'Security council',
    article: 'Constitution Art. 266',
    summary:
      'Chaired by the Prime Minister with the Defence, Home, Foreign, and Finance Ministers, Chief Secretary, and Chief of Army Staff. Recommends national security policy and Nepal Army mobilization to the Council of Ministers.',
    holders: [
      { name: PRIME_MINISTER.name, role: 'Chairperson (Prime Minister)', href: `/leadership/${PRIME_MINISTER.leaderId}` },
    ],
  },
  // Judiciary sub-units
  {
    id: 'constitutional-bench',
    title: 'Constitutional Bench',
    titleNe: 'संवैधानिक इजलास',
    branch: 'judiciary',
    tier: 'national',
    kind: 'Supreme bench',
    article: 'Constitution Art. 137',
    summary:
      'Special five-judge bench of the Supreme Court headed by the Chief Justice that hears disputes over jurisdiction between federal, provincial, and local tiers and constitutional challenges to federal or provincial laws.',
  },
  {
    id: 'foreign-employment-tribunal',
    title: 'Foreign Employment Tribunal',
    titleNe: 'वैदेशिक रोजगार न्यायाधिकरण',
    branch: 'judiciary',
    tier: 'national',
    kind: 'Specialised tribunal',
    summary: 'Hears cases assigned to the tribunal under the Foreign Employment Act. The Department of Foreign Employment investigates complaints separately.',
    article: 'Foreign Employment Act, 2064, section 64',
  },
  {
    id: 'special-courts',
    title: 'Special Court & Tribunals',
    titleNe: 'विशेष अदालत तथा न्यायाधिकरण',
    branch: 'judiciary',
    tier: 'national',
    kind: 'Specialised courts',
    article: 'Constitution Art. 152',
    summary:
      'Specialised judicial bodies including the Special Court (hearing CIAA corruption and money-laundering cases), Administrative Court, Labour Court, Revenue Tribunals, and Foreign Employment Tribunal.',
    services: ['Corruption trials (Special Court)', 'Administrative disputes', 'Labour disputes', 'Revenue appeals'],
  },
  {
    id: 'provincial-high-courts',
    title: '7 Provincial High Courts',
    titleNe: '७ प्रादेशिक उच्च अदालतहरू',
    branch: 'judiciary',
    tier: 'provincial',
    kind: 'Provincial courts',
    article: 'Constitution Art. 139',
    summary:
      'The seven provincial High Courts sitting in Biratnagar, Janakpur, Patan, Pokhara, Tulsipur, Surkhet and Dipayal, each exercising appellate and writ jurisdiction in its province.',
    stats: [{ label: 'High Courts', value: '7' }],
    links: [{ label: 'Provincial profiles', href: '/provinces' }],
  },
  ...PROVINCE_ROWS.map(row => ({
    id: `high-court-${row.slug}`,
    title: `High Court, ${row.highCourt}`,
    titleNe: `उच्च अदालत, ${row.highCourt}`,
    branch: 'judiciary' as OrgBranch,
    tier: 'provincial' as OrgTier,
    kind: 'Provincial court',
    summary: `High Court exercising appellate and writ jurisdiction across ${row.province} Province, sitting at ${row.highCourt}.`,
    links: [{ label: `${row.province} Province profile`, href: `/provinces/${row.slug}` }],
  })),
  // Part 27 Constitutional Inclusion Commissions
  ...[
    { id: 'comm-women', title: 'National Women Commission', titleNe: 'राष्ट्रिय महिला आयोग', article: 'Constitution Art. 252', summary: 'Formulates policies on women’s rights, monitors gender-based violence cases, and advises government on women’s empowerment.' },
    { id: 'comm-dalit', title: 'National Dalit Commission', titleNe: 'राष्ट्रिय दलित आयोग', article: 'Constitution Art. 255', summary: 'Monitors implementation of laws against caste discrimination and untouchability and recommends policies for Dalit empowerment.' },
    { id: 'comm-inclusion', title: 'National Inclusion Commission', titleNe: 'राष्ट्रिय समावेशी आयोग', article: 'Constitution Art. 258', summary: 'Studies and protects the rights of Khas Arya, backward classes, persons with disabilities, senior citizens, and marginalized communities.' },
    { id: 'comm-janajati', title: 'Indigenous Nationalities Commission', titleNe: 'आदिवासी जनजाति आयोग', article: 'Constitution Art. 261', summary: 'Protects and promotes the cultural, linguistic, and constitutional rights of indigenous nationalities (Adivasi Janajati).' },
    { id: 'comm-madhesi', title: 'Madhesi Commission', titleNe: 'मधेशी आयोग', article: 'Constitution Art. 262', summary: 'Monitors and recommends measures for the inclusion, cultural preservation, and socio-economic advancement of the Madhesi community.' },
    { id: 'comm-tharu', title: 'Tharu Commission', titleNe: 'थारु आयोग', article: 'Constitution Art. 263', summary: 'Protects the history, language, culture, and inclusion rights of the Tharu community.' },
    { id: 'comm-muslim', title: 'Muslim Commission', titleNe: 'मुस्लिम आयोग', article: 'Constitution Art. 264', summary: 'Studies socio-economic conditions and safeguards the constitutional rights and inclusion of the Muslim community.' },
  ].map(item => ({
    ...item,
    branch: 'constitutional' as OrgBranch,
    tier: 'national' as OrgTier,
    kind: 'Commission',
  })),
  // Seven Provinces & Provincial Organs
  {
    id: 'seven-provinces',
    title: 'Seven Provinces',
    titleNe: 'सात प्रदेशहरू',
    branch: 'state',
    tier: 'provincial',
    kind: 'Federal units',
    article: 'Constitution Schedule 4',
    summary:
      'Nepal comprises seven federal provinces—Koshi, Madhesh, Bagmati, Gandaki, Lumbini, Karnali, and Sudurpashchim—each with an elected Provincial Assembly, a provincial cabinet, a Chief of Province and a High Court.',
    stats: [
      { label: 'Provinces', value: '7' },
      { label: 'Total assembly seats', value: String(PROVINCE_TOTAL_SEATS) },
    ],
    links: [{ label: 'Browse all provinces', href: '/provinces' }],
  },
  ...PROVINCE_ROWS.map(row => ({
    id: `province-${row.slug}`,
    title: `${row.province} Province`,
    titleNe: `${row.province} प्रदेश`,
    branch: 'state' as OrgBranch,
    tier: 'provincial' as OrgTier,
    kind: 'Province',
    summary: `${row.province} Province has a ${row.seats}-member unicameral Provincial Assembly. Chief Minister ${row.cm} leads the cabinet. The High Court sits at ${row.highCourt}.`,
    holders: [
      { name: row.cm, role: 'Chief Minister', href: `/provinces/${row.slug}` },
      { name: row.governor, role: row.governorNote ? `Chief of Province (${row.governorNote.toLowerCase()})` : 'Chief of Province' },
      { name: row.speaker ?? 'Successor unconfirmed', role: 'Speaker, Provincial Assembly' },
    ],
    stats: [
      { label: 'Assembly seats', value: String(row.seats) },
      { label: 'High Court', value: row.highCourt },
    ],
    links: [
      { label: `${row.province} profile`, href: `/provinces/${row.slug}` },
      { label: 'Chief of Province', href: row.sources[0] },
      { label: 'Chief Minister', href: row.sources[1] },
      { label: row.speaker ? 'Assembly Speaker' : 'Reported Speaker vacancy', href: row.sources[2] },
      { label: `${row.province} agencies`, href: `/agencies?province=${encodeURIComponent(row.province)}` },
    ],
  })),
  {
    id: 'provincial-ppsc',
    title: 'Province Public Service Commission',
    titleNe: 'प्रदेश लोक सेवा आयोग',
    branch: 'constitutional',
    tier: 'provincial',
    kind: 'Provincial commission',
    article: 'Constitution Art. 244',
    summary:
      'Independent merit recruitment commission in each of the seven provinces conducting civil service examinations for provincial and local government staff.',
    links: [{ label: 'Provincial agencies', href: '/agencies?level=provincial' }],
  },
  {
    id: 'province-police',
    title: 'Province Police Office',
    titleNe: 'प्रदेश प्रहरी कार्यालय',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Law enforcement',
    article: 'Constitution Art. 268',
    links: [{ label: 'Nepal Police Mirror 2026, p. 60', href: 'https://www.nepalpolice.gov.np/media/filer_public/e1/fa/e1fa9fbe-45bd-4b14-be5a-5f656d5a7293/mirror_2026_merged.pdf#page=60' }],
    summary:
      'Nepal Police Headquarters coordinates the seven Provincial Police Offices through its Province Coordination Department. Article 268 separately provides for each province to have a provincial police organization.',
    services: ['Provincial Policing', 'Highway Safety', 'Criminal Investigation Support'],
  },
  // District Line Offices
  ...[
    { id: 'dist-dpo', title: 'District Police Office (DPO)', titleNe: 'जिल्ला प्रहरी कार्यालय', summary: 'Maintains district law and order, emergency response (100), FIR registration, and police clearance verification.', branch: 'executive' as OrgBranch },
    { id: 'dist-malpot', title: 'Land Revenue Office (Malpot)', titleNe: 'मालपोत कार्यालय', summary: 'Registers land titles (Lalpurja), property deed transfers, and real estate mortgages across the district.', branch: 'executive' as OrgBranch },
    { id: 'dist-napi', title: 'Survey Office (Napi)', titleNe: 'नापी कार्यालय', summary: 'Maintains cadastral parcel maps, executes land subdivisions (Kittakat), and verifies boundary demarcations.', branch: 'executive' as OrgBranch },
    { id: 'dist-dtco', title: 'District Treasury Controller (DTCO)', titleNe: 'कोष तथा लेखा नियन्त्रक कार्यालय', summary: 'Operates the district Single Treasury Account, disburses pensions, and audits federal/provincial spending.', branch: 'executive' as OrgBranch },
    { id: 'dist-health', title: 'District Health Office & Hospital', titleNe: 'जिल्ला स्वास्थ्य कार्यालय / अस्पताल', summary: 'Delivers district secondary healthcare, immunization programmes, and disease surveillance.', branch: 'executive' as OrgBranch },
    { id: 'dist-edcu', title: 'Education Dev. & Coord. Unit (EDCU)', titleNe: 'शिक्षा विकास तथा समन्वय इकाइ', summary: 'Coordinates school records, teacher archives, and national examinations across all 77 districts.', branch: 'executive' as OrgBranch },
    { id: 'dist-forest', title: 'Division Forest Office', titleNe: 'डिभिजन वन कार्यालय', summary: 'Protects state forests, registers Community Forest User Groups, and manages wildlife conservation.', branch: 'executive' as OrgBranch },
  ].map(item => ({
    ...item,
    tier: 'district' as OrgTier,
    kind: 'District office',
    links: [{ label: 'Browse 77 districts', href: '/agencies?level=district' }],
  })),
  // Local Municipal Service Sections
  ...[
    { id: 'loc-vital', title: 'Vital Registration & Wards', titleNe: 'पञ्जिकरण तथा वडा सेवा', summary: 'Handles birth, death, marriage, migration certificates, and citizenship recommendations at ward desks.' },
    { id: 'loc-tax', title: 'Local Revenue & Business Tax', titleNe: 'स्थानीय राजस्व तथा व्यवसाय दर्ता', summary: 'Collects property, house-rent, and local business registration taxes under Schedule 8 powers.' },
    { id: 'loc-edu', title: 'Municipal Education Section', titleNe: 'स्थानीय शिक्षा शाखा', summary: 'Manages community schools, basic education (up to Grade 12), and local teacher deployment.' },
    { id: 'loc-health', title: 'Basic Health & Clinics', titleNe: 'आधारभूत स्वास्थ्य सेवा', summary: 'Operates municipal hospitals, primary health centres, health posts, and immunization outreach.' },
    { id: 'loc-agri', title: 'Agriculture & Livestock Unit', titleNe: 'कृषि तथा पशुपन्छी सेवा', summary: 'Provides local agro-extension, seed subsidies, and veterinary services to farmers.' },
    { id: 'loc-employment', title: 'Employment Service Centre', titleNe: 'रोजगार सेवा केन्द्र', summary: 'Registers job seekers and connects residents to vacancies, training and employment programmes through the local government.' },
    { id: 'loc-urban', title: 'Urban Planning & Building Permits', titleNe: 'नक्सा पास तथा पूर्वाधार', summary: 'Approves building construction permits (Naksha Pass), municipal roads, and drinking water schemes.' },
  ].map(item => ({
    ...item,
    branch: 'executive' as OrgBranch,
    tier: 'local' as OrgTier,
    kind: 'Municipal section',
    links: [{ label: 'Browse 753 local units', href: '/agencies?level=palika' }],
  })),
]

export const ORG_NODES: Record<string, OrgNode> = Object.fromEntries(LIST_ROWS.map(node => [node.id, node]))

const ROMAN_NE_BY_ID: Record<string, string> = {
  'vice-president': 'Uparashtrapati',
  pm: 'Pradhanmantri',
  legislature: 'Byabasthapika',
  parliament: 'Sanghiya Sansad',
  hor: 'Pratinidhi Sabha',
  na: 'Rastriya Sabha',
  judiciary: 'Nyayapalika',
  'supreme-court': 'Sarvochcha Adalat',
  'high-courts': 'Uchcha Adalat',
  'district-courts': 'Jilla Adalat',
  'judicial-council': 'Nyaya Parishad',
  constitutional: 'Samvaidhanik Nikaya',
  'election-commission': 'Nirvachan Aayog',
  ciaa: 'Akhtiyar Durupayog Anusandhan Aayog',
  'auditor-general': 'Mahalekhaparikshak',
  'public-service-commission': 'Lok Sewa Aayog',
  'human-rights-commission': 'Rastriya Manav Adhikar Aayog',
  'fiscal-commission': 'Rastriya Prakritik Srot tatha Vitt Aayog',
  'attorney-general': 'Mahanyayadhivakta',
  'national-commissions': 'Rastriya Aayogharu',
  'federal-government': 'Sanghiya Tah',
  'provincial-government': 'Pradeshik Tah',
  'provincial-executive': 'Pradesh Karyalaya',
  governor: 'Pradesh Pramukh',
  'chief-minister': 'Pradeshka Pradhanmantri',
  'provincial-ministry': 'Pradesh Mantriparishad',
  'provincial-assembly': 'Pradesh Sabha',
  'district-government': 'Jilla Samanway',
  dao: 'Jilla Prashasan Karyalaya',
  dcc: 'Jilla Samanvay Samiti',
  'district-offices': 'Jilla Karyalayharu',
  'local-government': 'Sthaniye Tah',
  'local-executive-tier': 'Sthaniye Karyalaya',
  'local-executive': 'Nagar Pramukh / Gaunpalika Adhyaksh',
  'local-assembly': 'Nagar Sabha / Gaun Sabha',
  'ward-committee': 'Vada Samiti ra Vada Karyalaya',
  'judicial-committee': 'Nyayik Samiti',
  'local-offices': 'Sthaniye Prashasan ra Sewa',
  'constitutional-council': 'Samvaidhanik Parishad',
  'national-security-council': 'Rastriya Suraksha Parishad',
  'constitutional-bench': 'Samvaidhanik Ijlas',
  'special-courts': 'Vishesh Adalat tatha Nyayadhikaran',
  'provincial-high-courts': '7 Pradeshik Uchcha Adalatharu',
  'seven-provinces': 'Saat Pradeshharu',
  'provincial-ppsc': 'Pradesh Lok Sewa Aayog',
  'province-police': 'Pradesh Prahari Karyalaya',
  'comm-women': 'Rastriya Mahila Aayog',
  'comm-dalit': 'Rastriya Dalit Aayog',
  'comm-inclusion': 'Rastriya Samaveshi Aayog',
  'comm-janajati': 'Adivasi Janajati Aayog',
  'comm-madhesi': 'Madhesi Aayog',
  'comm-tharu': 'Tharu Aayog',
  'comm-muslim': 'Muslim Aayog',
}

for (const [id, romanNe] of Object.entries(ROMAN_NE_BY_ID)) {
  const node = ORG_NODES[id]
  if (node) node.romanNe = romanNe
}

for (const row of PROVINCE_ROWS) {
  const province = ORG_NODES[`province-${row.slug}`]
  if (province) province.romanNe = `${row.province} Pradesh`
  const highCourt = ORG_NODES[`high-court-${row.slug}`]
  if (highCourt) highCourt.romanNe = `Uchcha Adalat, ${row.highCourt}`
}

for (const id of MINISTRY_IDS) {
  const { chart, directory } = DIVISIONS[id]
  ORG_NODES[id].links?.push({ label: chart === directory ? 'Division directory' : 'Organization chart', href: chart })
}

const finance = ORG_NODES['ministry-finance']
finance.summary += ' The ministry chart lists nine internal divisions. The Department of Revenue Investigation remains listed while Parliament considers abolition.'
finance.links?.push({ label: 'Finance structure · Schedule 1.1 (PDF)', href: 'https://giwmscdnone.gov.np/media/files/Organization_chart_we4biko.pdf' })
const agriculture = ORG_NODES['ministry-agriculture']
agriculture.summary += ' The seven divisions follow the proposed organization chart. It combines animal health and livestock services. The staff directory includes both this structure and older assignments.'
agriculture.links?.push({ label: 'Staff assignments', href: DIVISIONS['ministry-agriculture'].directory })

const science = ORG_NODES['ministry-science']
science.summary += ' The independent National Innovation Center is a nonprofit. The national science policy proposes a Science, Technology and Innovation Fund. The 2080/81 budget included funding for innovation. A separate operating body named Nepal Innovation Fund could not be confirmed.'
science.links?.push(
  { label: 'Related nonprofit · National Innovation Center', href: 'https://nicnepal.org/about/' },
  { label: 'Science, Technology and Innovation Policy, section 12', href: 'https://giwmscdnone.gov.np/media/app/public/288/posts/1709918298_3.pdf#page=22' },
  { label: 'Innovation funding in the 2080/81 budget', href: 'https://techpana.com/en/innovation-fund-techpana-news-budget-nepal-government-techpana-news/' },
  { label: 'Separate proposed applied science fund · bill', href: 'https://giwmscdntwo.gov.np/media/app/public/288/posts/1718785367_27.pdf#page=2' },
)

const ministryTree: OrgTree[] = MINISTRY_IDS.map(id => ({
  id,
  children: MINISTRY_CHILDREN[id]?.length ? MINISTRY_CHILDREN[id] : undefined,
}))

const constitutionalChildren: OrgTree[] = [
  { id: 'election-commission' },
  { id: 'ciaa' },
  { id: 'auditor-general' },
  { id: 'public-service-commission' },
  { id: 'human-rights-commission' },
  { id: 'fiscal-commission' },
  {
    id: 'national-commissions',
    children: [
      { id: 'comm-women' },
      { id: 'comm-dalit' },
      { id: 'comm-inclusion' },
      { id: 'comm-janajati' },
      { id: 'comm-madhesi' },
      { id: 'comm-tharu' },
      { id: 'comm-muslim' },
    ],
  },
]

const specialCourts: OrgTree = {
  id: 'special-courts',
  children: [{ id: 'foreign-employment-tribunal' }],
}

const judiciaryChildren: OrgTree[] = [
  {
    id: 'supreme-court',
    children: [
      { id: 'constitutional-bench' },
      {
        id: 'high-courts',
        children: [
          {
            id: 'provincial-high-courts',
            children: PROVINCE_ROWS.map(row => ({ id: `high-court-${row.slug}` })),
          },
          { id: 'district-courts' },
        ],
      },
    ],
  },
  { id: 'judicial-council' },
  { id: 'judicial-service-commission' },
  { id: 'judicial-committee' },
  specialCourts,
]

const provincialMinistryChildren: OrgTree[] = PROVINCE_ROWS.map(({ slug, province }) => {
  const id = `province-${slug}`
  const { rows, source, note } = PROVINCIAL_PORTFOLIOS[slug]
  const office: [string, string] = ['Office of the Chief Minister and Council of Ministers', 'मुख्यमन्त्री तथा मन्त्रिपरिषद्को कार्यालय']
  const children = [office, ...rows].map(([name, nepali], index) => {
    const childId = `${id}-${orgSlug(name)}`
    const title = index === 0 ? name : `Ministry of ${name}`
    ORG_NODES[childId] = {
      id: childId, title, titleNe: index === 0 ? nepali : `${nepali} मन्त्रालय`,
      branch: 'executive', tier: 'provincial', kind: index === 0 ? 'Cabinet office' : 'Provincial ministry',
      tagline: province,
      summary: (index === 0
        ? `Coordinates cabinet business for ${province} Province.`
        : `The ${province} provincial cabinet assigns this portfolio responsibility for ${name.toLowerCase()}.`) + (note ? ' ' + note : ''),
      links: [{ label: 'Provincial portfolio list', href: source }],
    }
    return { id: childId }
  })
  const node = ORG_NODES[id]
  if (note) node.summary += ' ' + note
  node.links?.push({ label: 'Provincial portfolio list', href: source })
  node.stats?.push({ label: 'Ministries excluding the cabinet office', value: String(rows.length) })
  return { id, children }
})

const districtOfficeChildren: OrgTree[] = [
  { id: 'dist-dpo' },
  { id: 'dist-malpot' },
  { id: 'dist-napi' },
  { id: 'dist-dtco' },
  { id: 'dist-health' },
  { id: 'dist-edcu' },
  { id: 'dist-forest' },
]

const localOfficeChildren: OrgTree[] = [
  { id: 'loc-vital' },
  { id: 'loc-tax' },
  { id: 'loc-edu' },
  { id: 'loc-health' },
  { id: 'loc-agri' },
  { id: 'loc-employment' },
  { id: 'loc-urban' },
]

// Article 67 links the Vice President to the presidency through acting duties.
const federalOffices: OrgTree[] = [
  { id: 'president', children: [{ id: 'vice-president' }] },
  {
    id: 'pm',
    children: [
      { id: 'council-of-ministers', children: ministryTree },
      { id: 'national-security-council' },
    ],
  },
]

const branchTree: OrgTree[] = [
  {
    id: 'constitution',
    children: [
      {
        id: 'executive',
        children: [
          {
            id: 'federal-executive',
            children: [
              ...federalOffices,
              { id: 'attorney-general', children: [{ id: 'chief-attorney' }] },
            ],
          },
          {
            id: 'provincial-executive',
            children: [
              { id: 'governor' },
              { id: 'chief-minister', children: [{ id: 'provincial-ministry', children: [{ id: 'seven-provinces', children: provincialMinistryChildren }, { id: 'province-services' }] }] },
            ],
          },
          {
            id: 'local-executive-tier',
            children: [
              {
                id: 'local-executive',
                children: [{ id: 'ward-committee' }, { id: 'local-offices', children: localOfficeChildren }],
              },
            ],
          },
        ],
      },
      {
        id: 'legislature',
        children: [
          {
            id: 'parliament',
            children: [{ id: 'hor' }, { id: 'na' }],
          },
          { id: 'provincial-assembly' },
          { id: 'local-assembly' },
        ],
      },
      {
        id: 'judiciary',
        children: judiciaryChildren,
      },
      { id: 'constitutional-council' },
      {
        id: 'constitutional',
        children: constitutionalChildren,
      },
    ],
  },
]

const tierTree: OrgTree[] = [
  {
    id: 'state-people',
    children: [
      {
        id: 'federal-government',
        children: [
          { id: 'federal-executive', children: federalOffices },
          { id: 'attorney-general' },
          { id: 'constitutional-council' },
          { id: 'judicial-council' },
          { id: 'judicial-service-commission' },
          {
            id: 'parliament',
            children: [{ id: 'hor' }, { id: 'na' }],
          },
          { id: 'supreme-court', children: [{ id: 'constitutional-bench' }] },
          specialCourts,
          { id: 'constitutional', children: constitutionalChildren },
        ],
      },
      {
        id: 'provincial-government',
        children: [
          { id: 'governor' },
          { id: 'chief-minister', children: [{ id: 'provincial-ministry', children: [{ id: 'seven-provinces', children: provincialMinistryChildren }, { id: 'province-services' }] }] },
          { id: 'provincial-assembly' },
          { id: 'high-courts', children: PROVINCE_ROWS.map(row => ({ id: `high-court-${row.slug}` })) },
          { id: 'chief-attorney' },
          { id: 'provincial-ppsc' },
        ],
      },
      {
        id: 'district-government',
        children: [
          { id: 'dao' },
          { id: 'district-assembly', children: [{ id: 'dcc' }] },
          { id: 'district-courts' },
          { id: 'district-offices', children: districtOfficeChildren },
        ],
      },
      {
        id: 'local-government',
        children: [
          { id: 'local-executive' },
          { id: 'local-assembly' },
          { id: 'ward-committee' },
          { id: 'judicial-committee' },
          { id: 'local-offices', children: localOfficeChildren },
        ],
      },
    ],
  },
]

export const ORG_VIEWS: Record<'branch' | 'tier', { label: string; tree: OrgTree[] }> = {
  branch: { label: 'Three branches', tree: branchTree },
  tier: { label: 'By level', tree: tierTree },
}

export const BRANCH_ORDER: OrgBranch[] = ['executive', 'legislature', 'judiciary', 'constitutional', 'state']

export const DEFAULT_EXPANDED: Record<'branch' | 'tier', string[]> = {
  branch: ['constitution', 'executive', 'federal-executive', 'president'],
  tier: ['state-people', 'federal-government', 'federal-executive', 'president', 'provincial-government', 'district-government', 'local-government'],
}

export const ORG_KEY_HOLDERS = [
  { office: 'President', name: 'Ram Chandra Paudel', since: '13 March 2023' },
  { office: 'Vice President', name: 'Ram Sahaya Prasad Yadav', since: '20 March 2023' },
  { office: 'Prime Minister', name: 'Balendra Shah', since: '27 March 2026' },
  { office: 'Speaker, House of Representatives', name: 'Dol Prasad Aryal', since: '5 April 2026' },
  { office: 'Chairperson, National Assembly', name: 'Narayan Prasad Dahal', since: '12 March 2024' },
  { office: 'Chief Justice', name: 'Manoj Kumar Sharma', since: '19 May 2026' },
] as const

export const ORG_AS_OF = 'December 2026'

/** Portraits for key holders, keyed by office. President: official portrait
 *  via Wikimedia Commons. Vice President has no freely licensed portrait on
 *  Commons or in his Wikipedia article as of Dec 2026, so he is deliberately
 *  absent here and the page renders an initials tile instead. */
export const ORG_PHOTOS: Partial<Record<string, string>> = {
  President: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/President_Ram_Chandra_Poudel%2C_Official_portrait_%28January_2024%29.jpg/330px-President_Ram_Chandra_Poudel%2C_Official_portrait_%28January_2024%29.jpg',
}
