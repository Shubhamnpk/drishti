import { MINISTERS, PRIME_MINISTER } from '@/lib/cabinet'
import { PROVINCES as ADMIN_PROVINCES } from '@/lib/geo-constants'

// Structure of the Government of Nepal from the Constitution of Nepal 2015
// (as amended) plus the current holders verified in December 2026.
//
// This file is imported by a client component, so keep it plain data with no
// server-only imports. A node can appear in both trees (by branch and by
// tier): the node map holds the facts, the tree types hold the placement.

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
  rank?: 1 | 2 | 3 | 4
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
  speaker: string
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
    highCourt: 'Biratnagar',
  },
  Madhesh: {
    governor: 'Surendra Labh Karna',
    cm: 'Saroj Kumar Yadav',
    seats: 107,
    speaker: 'Ram Chandra Mandal',
    highCourt: 'Janakpur',
  },
  Bagmati: {
    governor: 'Deepak Prasad Devkota',
    cm: 'Kiran Thapa Magar',
    seats: 110,
    speaker: 'Bhuwan Kumar Pathak',
    highCourt: 'Patan',
  },
  Gandaki: {
    governor: 'Dilli Raj Bhatta',
    cm: 'Surendra Raj Pandey',
    seats: 60,
    speaker: 'Krishna Prasad Dhital',
    highCourt: 'Pokhara',
  },
  Lumbini: {
    governor: 'Krishna Bahadur Gharti Magar',
    cm: 'Chet Narayan Acharya',
    seats: 87,
    speaker: 'Tularam Gharti Magar',
    highCourt: 'Tulsipur',
  },
  Karnali: {
    governor: 'Yagya Raj Joshi',
    cm: 'Yam Lal Kandel',
    seats: 40,
    speaker: 'Nanda Gurung',
    highCourt: 'Surkhet',
  },
  Sudurpashchim: {
    governor: 'Najir Miya',
    cm: 'Kamal Bahadur Shah',
    seats: 53,
    speaker: 'Bhim Bahadur Bhandari',
    highCourt: 'Dipayal',
  },
}

const PROVINCE_ROWS: ProvinceRow[] = ADMIN_PROVINCES.map(({ name, slug }) => ({
  province: name,
  slug,
  ...PROVINCE_OFFICIALS[name],
}))

export const PROVINCE_TOTAL_SEATS = PROVINCE_ROWS.reduce((sum, row) => sum + row.seats, 0)

type SubUnitSeed = { name: string; acronym?: string; kind?: string; summary?: string }
type DeptSeed = {
  name: string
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

type MinistryMetadata = { id: string; titleNe: string; romanNe?: string }

const MINISTRY_BY_NAME: Record<string, MinistryMetadata> = {
  'Office of the Prime Minister and Council of Ministers': {
    id: 'ministry-opmcm', titleNe: 'प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय', romanNe: 'Pradhanmantri tatha Mantriparishadko Karyalaya',
  },
  'Ministry of Defence': { id: 'ministry-defence', titleNe: 'रक्षा मन्त्रालय', romanNe: 'Raksha Mantralaya' },
  'Ministry of Finance': { id: 'ministry-finance', titleNe: 'अर्थ मन्त्रालय', romanNe: 'Arth Mantralaya' },
  'Ministry of Law, Justice and Parliamentary Affairs': { id: 'ministry-law', titleNe: 'कानून, न्याय तथा संसदीय मामिला मन्त्रालय', romanNe: 'Kanun, Nyaya tatha Sansadiya Mamala Mantralaya' },
  'Ministry of Foreign Affairs': { id: 'ministry-foreign', titleNe: 'परराष्ट्र मन्त्रालय', romanNe: 'Pararashtra Mantralaya' },
  'Ministry of Energy, Water Resources and Irrigation': { id: 'ministry-energy', titleNe: 'ऊर्जा, जलस्रोत तथा सिँचाइ मन्त्रालय', romanNe: 'Urja, Jalsrota tatha Sinchai Mantralaya' },
  'Ministry of Home Affairs': { id: 'ministry-home', titleNe: 'गृह मन्त्रालय', romanNe: 'Griha Mantralaya' },
  'Ministry of Infrastructure Development': { id: 'ministry-infra', titleNe: 'भौतिक पूर्वाधार विकास मन्त्रालय', romanNe: 'Bhaudhik Purvadhar Bikash Mantralaya' },
  'Ministry of Science, Technology and Innovation': { id: 'ministry-science', titleNe: 'विज्ञान, प्रविधि तथा नवप्रवर्तन मन्त्रालय', romanNe: 'Vigyan, Pravidhi tatha Nava-pravartan Mantralaya' },
  'Ministry of Women, Children, Gender and Sexual Minorities and Social Security': { id: 'ministry-women', titleNe: 'महिला, बालबालिका तथा सामाजिक सुरक्षा मन्त्रालय', romanNe: 'Mahila, Balbalika tatha Samajik Suraksha Mantralaya' },
  'Ministry of Land Management, Cooperatives, Federal Affairs and General Administration': { id: 'ministry-land', titleNe: 'भूमि व्यवस्था, सहकारी तथा संघीय मामिला मन्त्रालय', romanNe: 'Bhumi Byabastha, Sahakari tatha Sanghiya Mamala Mantralaya' },
  'Ministry of Health and Food Safety': { id: 'ministry-health', titleNe: 'स्वास्थ्य तथा खाद्य सुरक्षा मन्त्रालय', romanNe: 'Swasthya tatha Khadya Suraksha Mantralaya' },
  'Ministry of Education and Sports': { id: 'ministry-education', titleNe: 'शिक्षा तथा खेलकुद मन्त्रालय', romanNe: 'Shiksha tatha Khelkud Mantralaya' },
  'Ministry of Culture, Tourism and Civil Aviation': { id: 'ministry-culture', titleNe: 'संस्कृति, पर्यटन तथा नागरिक उड्डयन मन्त्रालय', romanNe: 'Sanskriti, Paryatan tatha Nagarik Uddyan Mantralaya' },
  'Ministry of Information and Communication': { id: 'ministry-communication', titleNe: 'सञ्चार तथा सूचना प्रविधि मन्त्रालय', romanNe: 'Sanchar tatha Suchana Pravidhi Mantralaya' },
  'Ministry of Agriculture, Forests and Environment': { id: 'ministry-agriculture', titleNe: 'कृषि, वन तथा वातावरण मन्त्रालय', romanNe: 'Krishi, Van tatha Vatavaran Mantralaya' },
  'Ministry of Industry, Commerce and Supplies': { id: 'ministry-industry', titleNe: 'उद्योग, वाणिज्य तथा आपूर्ति मन्त्रालय', romanNe: 'Udyog, Banijya tatha Aapurti Mantralaya' },
  'Ministry of Youth, Labour and Employment': { id: 'ministry-youth', titleNe: 'युवा, श्रम तथा रोजगार मन्त्रालय', romanNe: 'Yuva, Shram tatha Rojgar Mantralaya' },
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
      name: 'Department of Revenue Investigation',
      acronym: 'DRI',
      kind: 'Department',
      summary:
        'Investigates revenue leakage, tax evasion, and foreign exchange violations across federal customs and domestic revenue streams.',
      address: 'Pulchowk, Lalitpur',
      website: 'https://dri.gov.np',
      services: ['Revenue Leakage Investigation', 'VCTS Freight Tracking', 'Tax Evasion Enforcement'],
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
        'The national army defends sovereignty and territorial integrity, supports disaster response and civil reconstruction, and contributes troops to United Nations peacekeeping missions.',
      address: 'Bhadrakali, Kathmandu',
      website: 'https://nepalarmy.mil.np',
      services: ['National defence', 'Disaster response and rescue', 'UN peacekeeping', 'Civil-military coordination'],
      children: [
        { name: 'Army Headquarters', kind: 'Command', summary: 'Operational command of the Nepali Army under the Chief of Army Staff.' },
        { name: 'Divisional Commands', kind: 'Command', summary: 'Regional army commands responsible for field formations across the country.' },
      ],
    },
  ],
  'ministry-finance': [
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
      acronym: 'FCGO',
      summary:
        'Maintains the single treasury account, controls government payments, disburses salaries and pensions and produces consolidated public accounts.',
      address: 'Anamnagar, Kathmandu',
      website: 'https://fcgo.gov.np',
      services: ['Treasury single account', 'Government payroll and pensions', 'Expenditure control', 'Annual accounts'],
    },
    {
      name: 'Public Debt Management Office',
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
      kind: 'Central bank',
      summary:
        'The central bank of Nepal: issues currency, conducts monetary policy, supervises banks and financial institutions and manages foreign exchange reserves.',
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
    {
      name: 'Legislation Drafting Division',
      kind: 'Division',
      summary:
        'Prepares bills, ordinances and subordinate legislation for the government and checks draft laws for consistency with the Constitution.',
      services: ['Bill drafting', 'Ordinance drafting', 'Legal vetting'],
    },
    {
      name: 'Justice Administration and Reform Division',
      kind: 'Division',
      summary:
        'Coordinates court reform, legal aid and justice sector policy among the judiciary, prosecutors and correctional institutions.',
      services: ['Court reform', 'Legal aid coordination', 'Justice sector policy'],
    },
    {
      name: 'Parliamentary Affairs Division',
      kind: 'Division',
      summary:
        'Coordinates the government legislative agenda with Federal Parliament, tracks bills and manages responses to parliamentary committees.',
      services: ['Bill tracking', 'Committee coordination', 'Parliamentary questions'],
    },
    {
      name: 'Treaty and International Law Division',
      kind: 'Division',
      summary:
        'Advises on international law, reviews treaties before ratification and coordinates reporting under international conventions.',
      services: ['Treaty review', 'International law advice', 'Convention reporting'],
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
      name: 'Consular Services Division',
      kind: 'Division',
      summary:
        'Protects Nepali citizens abroad, coordinates consular assistance with missions and handles consular authentication and welfare cases.',
      services: ['Citizen welfare abroad', 'Consular authentication', 'Repatriation support'],
    },
    {
      name: 'United Nations and International Organizations Division',
      kind: 'Division',
      summary:
        'Handles Nepal’s engagement with the United Nations, specialised agencies and multilateral bodies.',
      services: ['UN affairs', 'Multilateral negotiations', 'Treaty bodies'],
    },
    {
      name: 'Regional Organizations Division',
      kind: 'Division',
      summary:
        'Coordinates Nepal’s participation in SAARC, BIMSTEC and other regional groupings.',
      services: ['SAARC', 'BIMSTEC', 'Regional cooperation'],
    },
    {
      name: 'Bilateral Affairs Division',
      kind: 'Division',
      summary:
        'Manages relations with individual countries, joint commissions and bilateral agreements.',
      services: ['Bilateral dialogues', 'Joint commissions', 'Agreements'],
    },
    {
      name: 'Protocol Division',
      kind: 'Division',
      summary:
        'Handles diplomatic protocol, immunities and privileges of foreign missions in Kathmandu.',
      services: ['Diplomatic protocol', 'Mission accreditation', 'State visits'],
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
      children: [
        { name: 'Hydropower Licensing Offices', kind: 'Service desk', summary: 'Processes survey, generation and transmission licence applications.' },
      ],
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
        { name: '77 District Police Offices', kind: 'Field network', summary: 'District-level police command and community policing units.' },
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
      name: 'National ID and Civil Registration Department',
      kind: 'Department',
      summary:
        'Coordinates civil registration including birth, death and marriage records and the national identity card programme.',
      address: 'Kathmandu',
      services: ['Citizenship and civil registration records', 'National ID enrolment', 'Vital statistics'],
      children: [
        { name: 'District Administration Offices', kind: 'Field network', summary: '77 DAOs deliver citizenship, registration and national ID services at district level.' },
      ],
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
      children: [
        { name: 'Transport Management Offices', kind: 'Field network', summary: 'Provincial and district offices issuing licences, bluebooks and permits.' },
      ],
    },
    {
      name: 'Department of Railways',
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
      name: 'Nepal Academy of Science and Technology',
      acronym: 'NAST',
      kind: 'Academy',
      summary:
        'Promotes scientific research, advises government on science policy and runs research grants and laboratories.',
      address: 'Khumaltar, Lalitpur',
      website: 'https://nast.gov.np',
      services: ['Science research grants', 'Science policy advice', 'National laboratories', 'Science awards'],
    },
    {
      name: 'National Innovation Centre',
      acronym: 'NIC',
      kind: 'Centre',
      summary:
        'Supports startups, inventors and technology innovators with incubation, prototyping and commercialisation facilities.',
      address: 'Kathmandu',
      services: ['Startup incubation', 'Prototyping labs', 'Innovation grants', 'Technology transfer'],
    },
    {
      name: 'Science, Technology and Innovation Policy Division',
      kind: 'Division',
      summary:
        'Formulates science, technology and innovation policy, coordinates research priorities and manages international technology cooperation.',
      services: ['STI policy', 'Research coordination', 'Technology cooperation'],
    },
    {
      name: 'Research and Development Division',
      kind: 'Division',
      summary:
        'Coordinates applied research programmes, standards for research institutions and monitoring of public research funding.',
      services: ['Applied research programmes', 'Research standards', 'Grant monitoring'],
    },
  ],
  'ministry-women': [
    {
      name: 'Department of Women and Children',
      kind: 'Department',
      summary:
        'Runs programmes for women’s empowerment, child development and protection, and coordinates one-stop crisis management centres.',
      services: ['Child protection', 'Women’s empowerment', 'Gender-based violence response', 'Child helpline 1098'],
      children: [
        { name: 'One-Stop Crisis Management Centres', kind: 'Service centre', summary: 'Hospitals-based centres offering medical, legal and psychosocial support to survivors.' },
      ],
    },
    {
      name: 'National Women Commission',
      kind: 'Commission',
      summary:
        'Monitors gender equality, investigates complaints of discrimination against women and recommends policy and legal reform.',
      services: ['Complaint investigation', 'Gender equality monitoring', 'Policy recommendations'],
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
      kind: 'Fund',
      summary:
        'Contributory social security scheme providing pensions, medical benefits and accident cover to formal and informal workers.',
      address: 'Kathmandu',
      website: 'https://ssf.gov.np',
      services: ['Old-age pension', 'Medical insurance', 'Accident and maternity benefits', 'Scheme registration'],
    },
    {
      name: 'Gender Equality and Social Inclusion Division',
      kind: 'Division',
      summary:
        'Mainstreams gender equality and social inclusion across government budget, policy and programme design.',
      services: ['GESI mainstreaming', 'Gender budget audit', 'Social inclusion policy'],
    },
  ],
  'ministry-land': [
    {
      name: 'Survey Department',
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
      name: 'Department of Land Reform and Management',
      kind: 'Department',
      summary:
        'Implements land reform policy, manages public land and land records and runs land administration training and research.',
      services: ['Land reform policy', 'Public land management', 'Land records'],
      children: [
        { name: 'Land Revenue Offices', acronym: 'Malpot', kind: 'Field network', summary: 'District land revenue offices register deeds, mortgages and ownership transfers.' },
      ],
    },
    {
      name: 'Department of Cooperatives',
      kind: 'Department',
      summary:
        'Registers and regulates cooperatives, audits their accounts and promotes the cooperative sector.',
      address: 'Lalitpur',
      services: ['Cooperative registration', 'Cooperative audit', 'Regulatory supervision', 'Sector promotion'],
      children: [
        { name: 'Cooperative Offices', kind: 'Field network', summary: 'Division and district offices registering and supervising cooperatives.' },
      ],
    },
    {
      name: 'Federal Affairs and General Administration Division',
      kind: 'Division',
      summary:
        'Coordinates relations between the federal government, provinces and local units and oversees local government administration.',
      services: ['Federal-provincial coordination', 'Local government support', 'Inter-government relations'],
    },
  ],
  'ministry-health': [
    {
      name: 'Department of Health Services',
      acronym: 'DoHS',
      summary:
        'Implements national health programmes, manages public health facilities and coordinates disease control, maternal health and immunisation.',
      address: 'Ramshah Path, Kathmandu',
      website: 'https://dohs.gov.np',
      services: ['Immunisation programme', 'Maternal and child health', 'Disease control', 'Hospital services'],
      children: [
        { name: 'Provincial Health Directorates', kind: 'Field network', summary: 'Seven provincial directorates coordinating health programmes in the provinces.' },
        { name: '77 District Health Offices', kind: 'Field network', summary: 'District health offices running local public health programmes and hospitals.' },
      ],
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
      name: 'Department of Education',
      acronym: 'DoE',
      summary:
        'Runs school education programmes, teacher management, school grants and quality assurance through district education offices.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://doe.gov.np',
      services: ['School grants', 'Teacher management', 'Basic education programmes', 'School monitoring'],
      children: [
        { name: 'Education Development and Coordination Units', acronym: 'EDCU', kind: 'Field network', summary: 'District units coordinating school education in all 77 districts.' },
      ],
    },
    {
      name: 'Centre for Education and Human Resource Development',
      acronym: 'CEHRD',
      kind: 'Centre',
      summary:
        'Develops teacher training, curriculum delivery materials and education management training for schools and local governments.',
      address: 'Sanothimi, Bhaktapur',
      website: 'https://cehrd.gov.np',
      services: ['Teacher training', 'Education materials', 'School leadership training'],
    },
    {
      name: 'National Examination Board',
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
      name: 'Department of Tourism',
      kind: 'Department',
      summary:
        'Regulates trekking and travel businesses, manages tourism statistics and coordinates tourism promotion and visitor safety.',
      address: 'Bhrikutimandap, Kathmandu',
      services: ['Trekking agency licensing', 'Tourist safety', 'Tourism statistics', 'Tourism policy'],
      children: [
        { name: 'Trekking Information Management System', acronym: 'TIMS', kind: 'Service desk', summary: 'Card and permit system for trekkers in protected areas.' },
      ],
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
    {
      name: 'Culture and Heritage Division',
      kind: 'Division',
      summary:
        'Coordinates cultural policy, language and literature promotion, and conservation of intangible heritage.',
      services: ['Cultural policy', 'Heritage conservation', 'Language and literature'],
    },
  ],
  'ministry-communication': [
    {
      name: 'Department of Information and Broadcasting',
      acronym: 'DIB',
      summary:
        'Runs government communication, registers and regulates media houses and coordinates government advertising and press policy.',
      address: 'Singha Durbar, Kathmandu',
      services: ['Government information', 'Media registration', 'Press accreditation', 'Broadcasting regulation'],
      children: [
        { name: 'District Information Offices', kind: 'Field network', summary: 'District offices sharing government information and public notices.' },
      ],
    },
    {
      name: 'Department of Postal Services',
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
      name: 'National Information Technology Centre',
      acronym: 'NITC',
      kind: 'Centre',
      summary:
        'Operates government data centres, builds e-government systems and sets information security standards for public agencies.',
      address: 'Singha Durbar, Kathmandu',
      services: ['Government data centre', 'e-Government platforms', 'Information security', 'Government network'],
    },
    {
      name: 'Radio Nepal',
      kind: 'Public broadcaster',
      summary:
        'National public radio broadcaster producing news, information and cultural programmes in Nepali and local languages.',
      services: ['National radio news', 'Regional broadcasting', 'Public information'],
      children: [
        { name: 'Regional Broadcasting Centres', kind: 'Field network', summary: 'Regional stations producing and transmitting local programmes.' },
      ],
    },
    {
      name: 'Nepal Television',
      kind: 'Public broadcaster',
      summary:
        'Public television broadcaster providing national news, education and cultural programming.',
      services: ['National television news', 'Educational programming', 'Public broadcasting'],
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
      name: 'Department of Agriculture',
      acronym: 'DoA',
      summary:
        'Promotes crop production, manages agriculture extension and input programmes and supports farmers with training and technology.',
      address: 'Hariharbhawan, Lalitpur',
      website: 'https://doa.gov.np',
      services: ['Crop development', 'Agriculture extension', 'Seed and fertilizer programmes', 'Farmer support'],
      children: [
        { name: 'Agriculture Knowledge Centres', kind: 'Field network', summary: 'District extension centres providing technical advice to farmers.' },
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
      children: [
        { name: 'Veterinary Hospitals and Livestock Service Offices', kind: 'Field network', summary: 'District livestock offices and veterinary hospitals.' },
      ],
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
      name: 'Department of Forests and Soil Conservation',
      acronym: 'DoFSC',
      summary:
        'Manages national forests, community forests and soil conservation and implements forest sector policy.',
      address: 'Singha Durbar, Kathmandu',
      website: 'https://dofsc.gov.np',
      services: ['Forest management', 'Community forestry', 'Soil conservation', 'Tree felling permits'],
      children: [
        { name: 'Division Forest Offices', kind: 'Field network', summary: 'District and division forest offices managing state and community forests.' },
      ],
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
      kind: 'Department',
      summary:
        'Assesses environmental impact, monitors pollution and climate change and enforces environmental standards.',
      address: 'Singha Durbar, Kathmandu',
      services: ['Environmental impact assessment', 'Pollution monitoring', 'Climate change coordination', 'Environmental permits'],
    },
    {
      name: 'Department of Plant Resources',
      kind: 'Department',
      summary:
        'Studies medicinal plants and plant biodiversity, manages herbal resources and operates research gardens.',
      address: 'Godavari, Lalitpur',
      services: ['Medicinal plant research', 'Herbal resource conservation', 'Botanical gardens'],
    },
  ],
  'ministry-industry': [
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
      children: [
        { name: 'District Supply Offices', kind: 'Field network', summary: 'District offices monitoring market prices, stock and consumer complaints.' },
      ],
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
      name: 'Department of Labour and Occupational Safety',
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
      children: [
        { name: 'Labour Attaché Offices', kind: 'Field network', summary: 'Overseas labour offices supporting Nepali workers in destination countries.' },
        { name: 'Foreign Employment Tribunal', kind: 'Tribunal', summary: 'Adjudicates disputes between workers and manpower agencies.' },
      ],
    },
    {
      name: 'National Youth Council',
      kind: 'Council',
      summary:
        'Coordinates youth policy, supports youth organisations and promotes youth participation in national development.',
      services: ['Youth policy', 'Youth grants', 'Volunteer programmes'],
    },
    {
      name: 'Employment Service Centre',
      kind: 'Centre',
      summary:
        'Registers job seekers, provides career counselling and matches workers with domestic and foreign employers.',
      services: ['Job seeker registration', 'Career counselling', 'Job matching', 'Labour market information'],
      children: [
        { name: 'Employment Service Offices', kind: 'Field network', summary: 'Regional centres offering job matching and counselling.' },
      ],
    },
    {
      name: 'Prime Minister Employment Programme',
      kind: 'Programme',
      summary:
        'Provides wage employment and self-employment support to unemployed citizens through local governments.',
      services: ['Wage employment', 'Self-employment grants', 'Worker registration'],
    },
  ],
}

// Internal divisions of each ministry plus autonomous regulators, boards and
// state-owned enterprises attached to the ministry. Kept separate from the
// department list above so each ministry can mix departments, divisions,
// councils, regulators and state companies.
const EXTRA_NODES: Record<string, DeptSeed[]> = {
  'ministry-defence': [
    { name: 'Defence Policy and Planning Division', kind: 'Division', summary: 'Formulates defence policy, plans military cooperation and coordinates with security agencies.' },
    { name: 'Defence Coordination Division', kind: 'Division', summary: 'Coordinates defence administration, welfare and inter-agency matters for the ministry.' },
  ],
  'ministry-finance': [
    { name: 'Budget and Programme Division', kind: 'Division', summary: 'Prepares the annual federal budget, medium-term expenditure framework and programme budgeting.' },
    { name: 'Revenue and Tax Policy Division', kind: 'Division', summary: 'Formulates tax policy, reviews revenue laws and coordinates revenue administration with IRD and Customs.' },
    { name: 'Economic Cooperation and Coordination Division', kind: 'Division', summary: 'Coordinates foreign aid, development partners and international economic cooperation.' },
    { name: 'Financial Sector Management Division', kind: 'Division', summary: 'Oversees banking, insurance, capital markets and state financial institutions.' },
    { name: 'Public Expenditure Management Division', kind: 'Division', summary: 'Sets spending rules, monitors public expenditure and coordinates the treasury and accounting system.' },
    { name: 'Securities Board of Nepal', acronym: 'SEBON', kind: 'Regulator', summary: 'Regulates and supervises the securities market, stock exchanges, brokers and listed companies.', address: 'Lazimpat, Kathmandu', website: 'https://sebon.gov.np', services: ['Securities market regulation', 'Company listings', 'Broker licensing', 'Investor protection'] },
    { name: 'Nepal Insurance Authority', acronym: 'NIA', kind: 'Regulator', summary: 'Regulates and supervises insurance companies, agents and insurance intermediaries.', services: ['Insurer licensing', 'Policyholder protection', 'Insurance supervision'] },
    { name: 'Deposit and Credit Guarantee Corporation', acronym: 'DCGC', kind: 'State institution', summary: 'Provides deposit and credit guarantees to protect depositors in licensed financial institutions.', services: ['Deposit guarantee', 'Credit guarantee'] },
  ],
  'ministry-law': [
    { name: 'Human Rights and International Humanitarian Law Division', kind: 'Division', summary: 'Coordinates human rights treaty reporting, international humanitarian law and justice sector rights issues.' },
    { name: 'Law Division', kind: 'Division', summary: 'Provides legal advice to ministries, examines draft legislation and handles government litigation coordination.' },
  ],
  'ministry-foreign': [
    { name: 'Economic Diplomacy and Development Cooperation Division', kind: 'Division', summary: 'Promotes economic diplomacy, foreign investment and development partnership through Nepali missions.' },
    { name: 'Institute of Foreign Affairs', acronym: 'IFA', kind: 'Institute', summary: 'Trains diplomats, conducts foreign policy research and hosts policy dialogues on international affairs.', address: 'Tripureshwor, Kathmandu', services: ['Diplomatic training', 'Foreign policy research', 'Policy dialogues'] },
  ],
  'ministry-energy': [
    { name: 'Power Division', kind: 'Division', summary: 'Coordinates hydropower generation, transmission, distribution and rural electrification policy.' },
    { name: 'Water Resources and Irrigation Division', kind: 'Division', summary: 'Coordinates irrigation development, river training, water use and water resources policy.' },
    { name: 'Energy Policy and Coordination Division', kind: 'Division', summary: 'Develops energy policy, coordinates energy planning and monitors sector performance.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, project appraisal and monitoring of energy and water programmes.' },
  ],
  'ministry-home': [
    { name: 'Security and Coordination Division', kind: 'Division', summary: 'Coordinates internal security policy, law enforcement agencies and public order.' },
    { name: 'Civil Registration and National ID Division', kind: 'Division', summary: 'Sets policy for civil registration, citizenship records and the national identity card.' },
    { name: 'Disaster Management Division', kind: 'Division', summary: 'Coordinates disaster policy, preparedness and relief with NDRRMA and districts.' },
    { name: 'Border Management Division', kind: 'Division', summary: 'Coordinates border security, border points and cross-border administration.' },
    { name: 'Department of Prison Management', kind: 'Department', summary: 'Manages prisons, prisoner welfare, correctional facilities and prison security.', services: ['Prison administration', 'Prisoner welfare', 'Correctional services'] },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates home ministry planning, budget and monitoring of security and administrative programmes.' },
  ],
  'ministry-infra': [
    { name: 'Road and Transport Division', kind: 'Division', summary: 'Coordinates road, bridge, rail and transport policy and infrastructure programmes.' },
    { name: 'Urban Development and Water Supply Division', kind: 'Division', summary: 'Coordinates urban planning, building construction and drinking water policy.' },
    { name: 'Building and Housing Division', kind: 'Division', summary: 'Oversees government buildings, housing policy and building code implementation.' },
    { name: 'Planning, Monitoring and Evaluation Division', kind: 'Division', summary: 'Coordinates planning, monitoring and evaluation of infrastructure projects.' },
    { name: 'Nepal Water Supply Corporation', acronym: 'NWSC', kind: 'State enterprise', summary: 'State-owned water utility supplying drinking water and sewerage services in urban service areas.', address: 'Tripureshwor, Kathmandu', website: 'https://nwsc.gov.np', services: ['Drinking water distribution', 'Sewerage connections', 'Water tanker service'] },
  ],
  'ministry-science': [
    { name: 'Science and Technology Policy Division', kind: 'Division', summary: 'Coordinates science, technology and innovation policy and sector plans.' },
    { name: 'Innovation and Startup Division', kind: 'Division', summary: 'Supports startups, innovation incubation and technology entrepreneurship.' },
    { name: 'Research Coordination Division', kind: 'Division', summary: 'Coordinates national research priorities, public research funding and research institutions.' },
    { name: 'International Cooperation Division', kind: 'Division', summary: 'Promotes international collaboration in science, technology and innovation.' },
    { name: 'Nepal Innovation Fund', kind: 'Fund', summary: 'Provides matching grants and financing for innovative enterprises and technology ventures.' },
  ],
  'ministry-women': [
    { name: 'Women Development Division', kind: 'Division', summary: 'Coordinates women empowerment, gender equality and women development programmes.' },
    { name: 'Child Development Division', kind: 'Division', summary: 'Coordinates child rights, child protection and child development programmes.' },
    { name: 'Social Security and Inclusion Division', kind: 'Division', summary: 'Coordinates social security policy and social inclusion programmes for vulnerable groups.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, budget, monitoring and evaluation.' },
  ],
  'ministry-land': [
    { name: 'Land Management Division', kind: 'Division', summary: 'Coordinates land management, land reform, surveying and land records policy.' },
    { name: 'Cooperatives Development Division', kind: 'Division', summary: 'Coordinates cooperative policy, promotion and regulatory coordination.' },
    { name: 'Federal Affairs Division', kind: 'Division', summary: 'Coordinates federal-provincial-local relations and inter-government cooperation.' },
    { name: 'General Administration Division', kind: 'Division', summary: 'Coordinates civil service administration, local government staffing and administrative reform.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, monitoring and evaluation.' },
  ],
  'ministry-health': [
    { name: 'Policy, Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates health policy, planning, budgeting and monitoring of health programmes.' },
    { name: 'Public Health and Disease Control Division', kind: 'Division', summary: 'Coordinates disease control, immunisation, public health surveillance and health promotion.' },
    { name: 'Curative Services Division', kind: 'Division', summary: 'Oversees hospital services, clinical standards and referral health care.' },
    { name: 'Health Workforce Development Division', kind: 'Division', summary: 'Coordinates health workforce planning, training, licensing and deployment.' },
    { name: 'Quality Assurance and Standards Division', kind: 'Division', summary: 'Sets and monitors health service quality standards and hospital accreditation.' },
    { name: 'Nursing and Social Security Division', kind: 'Division', summary: 'Coordinates nursing services and health-related social security programmes.' },
    { name: 'Nepal Medical Council', acronym: 'NMC', kind: 'Council', summary: 'Registers medical practitioners and enforces medical ethics and professional standards.', website: 'https://nmc.org.np', services: ['Doctor registration', 'Medical ethics', 'Professional licensing'] },
    { name: 'Nepal Nursing and Midwifery Council', kind: 'Council', summary: 'Registers nurses and midwives and sets nursing education and practice standards.', services: ['Nurse registration', 'Midwifery standards', 'Nursing education recognition'] },
  ],
  'ministry-education': [
    { name: 'School Education Division', kind: 'Division', summary: 'Coordinates basic and secondary education policy, school management and quality.' },
    { name: 'Higher Education Division', kind: 'Division', summary: 'Coordinates university policy, higher education quality and scholarships.' },
    { name: 'Technical and Vocational Education and Skills Development Division', kind: 'Division', summary: 'Coordinates technical and vocational education and skills development policy.' },
    { name: 'Sports Development Division', kind: 'Division', summary: 'Coordinates sports policy, national sports institutions and athlete development.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, budget, monitoring and evaluation.' },
    { name: 'Education Review Office', acronym: 'ERO', kind: 'Office', summary: 'Monitors school quality, inspects schools and publishes education reviews.' },
  ],
  'ministry-culture': [
    { name: 'Tourism Division', kind: 'Division', summary: 'Coordinates tourism policy, promotion, trekking and visitor management.' },
    { name: 'Civil Aviation Division', kind: 'Division', summary: 'Coordinates civil aviation policy, airport development and aviation safety oversight.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, monitoring and evaluation.' },
    { name: 'Nepal Airlines Corporation', acronym: 'NAC', kind: 'State enterprise', summary: 'State-owned national flag carrier operating domestic and international flights.', address: 'Kantipath, Kathmandu', website: 'https://nepalairlines.com.np', services: ['International flights', 'Domestic flights', 'Cargo services'] },
    { name: 'Pashupati Area Development Trust', acronym: 'PADT', kind: 'Trust', summary: 'Manages the Pashupatinath temple area, religious heritage and pilgrimage facilities.', address: 'Pashupati, Kathmandu', services: ['Temple administration', 'Heritage conservation', 'Pilgrimage services'] },
    { name: 'Lumbini Development Trust', acronym: 'LDT', kind: 'Trust', summary: 'Develops and manages the Lumbini Buddhist pilgrimage and heritage area.', address: 'Lumbini, Rupandehi', services: ['Lumbini development', 'Buddhist heritage', 'Pilgrimage management'] },
  ],
  'ministry-communication': [
    { name: 'Communication and Information Technology Division', kind: 'Division', summary: 'Coordinates telecommunication, information technology and e-governance policy.' },
    { name: 'Media Policy and Coordination Division', kind: 'Division', summary: 'Coordinates media policy, press regulation and government communication.' },
    { name: 'Postal and Courier Services Division', kind: 'Division', summary: 'Coordinates postal services, courier regulation and postal policy.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, monitoring and evaluation.' },
    { name: 'Nepal Telecom', acronym: 'NT', kind: 'State enterprise', summary: 'State-owned telecommunications operator providing fixed, mobile, internet and data services nationwide.', address: 'Jawalakhel, Lalitpur', website: 'https://ntc.net.np', services: ['Mobile services', 'Fixed telephone', 'Internet and data', 'Enterprise connectivity'] },
    { name: 'Gorkhapatra Sansthan', kind: 'State enterprise', summary: 'State-owned publishing house publishing Gorkhapatra and The Rising Nepal newspapers.', address: 'Dharma Path, Kathmandu', services: ['Newspaper publishing', 'Public notices', 'Government publications'] },
  ],
  'ministry-agriculture': [
    { name: 'Agriculture Development Division', kind: 'Division', summary: 'Coordinates crop production, food security, seed and fertiliser policy.' },
    { name: 'Livestock Development Division', kind: 'Division', summary: 'Coordinates livestock, veterinary services and dairy development policy.' },
    { name: 'Forest and Wildlife Division', kind: 'Division', summary: 'Coordinates forest conservation, wildlife protection and community forestry policy.' },
    { name: 'Environment and Climate Change Division', kind: 'Division', summary: 'Coordinates environment protection, climate change adaptation and pollution policy.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, budget, monitoring and evaluation.' },
    { name: 'Dairy Development Corporation', acronym: 'DDC', kind: 'State enterprise', summary: 'State-owned dairy processor and marketer collecting milk through cooperatives and supplying dairy products.', address: 'Lainchaur, Kathmandu', website: 'https://ddc.gov.np', services: ['Milk collection', 'Dairy processing', 'Milk distribution'] },
  ],
  'ministry-industry': [
    { name: 'Industrial Development Division', kind: 'Division', summary: 'Coordinates industrial policy, investment promotion and special economic zones.' },
    { name: 'Commerce and Supplies Division', kind: 'Division', summary: 'Coordinates trade policy, import-export regulation and essential supplies.' },
    { name: 'Consumer Protection and Market Management Division', kind: 'Division', summary: 'Coordinates consumer protection policy and market monitoring.' },
    { name: 'Intellectual Property Division', kind: 'Division', summary: 'Coordinates patents, trademarks, copyright and intellectual property protection.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, monitoring and evaluation.' },
    { name: 'Food Management and Trading Company', acronym: 'FMTC', kind: 'State enterprise', summary: 'State-owned company supplying subsidised food, managing food stocks and stabilising market prices.', address: 'Teku, Kathmandu', services: ['Subsidised food distribution', 'Market stabilisation', 'Food stock management'] },
  ],
  'ministry-youth': [
    { name: 'Labour and Employment Division', kind: 'Division', summary: 'Coordinates labour policy, employment creation and industrial relations.' },
    { name: 'Youth Development Division', kind: 'Division', summary: 'Coordinates youth policy, youth participation and youth welfare programmes.' },
    { name: 'Foreign Employment Division', kind: 'Division', summary: 'Coordinates foreign employment policy, migrant worker protection and bilateral labour agreements.' },
    { name: 'Social Security and Welfare Division', kind: 'Division', summary: 'Coordinates social security policy and worker welfare programmes.' },
    { name: 'Planning and Monitoring Division', kind: 'Division', summary: 'Coordinates ministry planning, budget, monitoring and evaluation.' },
  ],
}

const MINISTRY_IDS: string[] = []
const MINISTRY_CHILDREN: Record<string, OrgTree[]> = {}
const DEPARTMENT_NODES: OrgNode[] = []

function buildDepartmentTree(ministryId: string, ministryTitle: string, seeds: DeptSeed[]): OrgTree[] {
  return seeds.map(seed => {
    const deptId = `${ministryId}-${orgSlug(seed.name)}`
    const subTree: OrgTree[] = (seed.children ?? []).map((child, childIndex) => {
      const childId = `${deptId}-sub-${childIndex + 1}`
      DEPARTMENT_NODES.push({
        id: childId,
        title: child.name,
        kind: child.kind ?? 'Office',
        branch: 'executive',
        tier: 'national',
        summary: child.summary ?? `A sub-unit under the ${seed.name} within the ${ministryTitle}.`,
        tagline: child.acronym,
      })
      return { id: childId }
    })
    DEPARTMENT_NODES.push({
      id: deptId,
      title: seed.name,
      kind: seed.kind ?? 'Department',
      branch: 'executive',
      tier: 'national',
      summary: seed.summary,
      tagline: [seed.acronym, seed.address].filter(Boolean).join(' · '),
      address: seed.address,
      website: seed.website,
      services: seed.services,
      article: `Under the ${ministryTitle}`,
      links: [
        ...(seed.links ?? []),
        ...(seed.website ? [{ label: seed.website.replace(/^https?:\/\//, ''), href: seed.website }] : []),
        { label: 'Agencies directory', href: '/agencies' },
      ],
    })
    return { id: deptId, children: subTree.length ? subTree : undefined }
  })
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
    'The central executive secretariat supporting the Prime Minister and Council of Ministers. Coordinates inter-ministerial policy, cabinet decisions, governance reform, national statistics, procurement monitoring, and anti-leakage investigations.',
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
    summary: `${member.name} heads the ${member.ministry} as ${member.portfolio} since ${member.tookOffice}. The ministry runs federal departments and agencies in its subject area and answers to the House of Representatives.`,
    article: 'Constitution Part 7',
    holders: [
      {
        name: member.name,
        role: `${member.portfolio} since ${member.tookOffice}`,
        href: `/leadership/${member.leaderId}`,
      },
    ],
    links: [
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
    id: 'constitution',
    title: 'Constitution of Nepal',
    titleNe: 'नेपालको संविधान',
    romanNe: 'Nepalko Samvidhan',
    branch: 'state',
    tier: 'national',
    kind: 'Supreme law',
    summary:
      'The Constitution of Nepal 2015, as amended, is the supreme law of the country. It establishes the three branches of the state, independent constitutional bodies, and the federal, provincial, district and local tiers of government.',
    article: 'Constitution of Nepal 2015 (as amended)',
    stats: [
      { label: 'Branches', value: '3' },
      { label: 'Tiers', value: '4' },
    ],
    links: [{ label: 'Constitution of Nepal', href: 'https://lawcommission.gov.np/en/archives/878' }],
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
      'Sovereignty of Nepal is vested in the people. The Constitution of Nepal 2015 distributes state power across three tiers of government—Federal, Provincial and Local—alongside the District coordination level.',
    stats: [
      { label: 'Branches', value: '3' },
      { label: 'Provinces', value: '7' },
      { label: 'Districts', value: '77' },
      { label: 'Local units', value: '753' },
    ],
    links: [
      { label: 'Constitution of Nepal', href: 'https://lawcommission.gov.np/en/archives/878' },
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
      'Executive power is exercised across three constitutional levels: Federal (President as Head of State; Prime Minister and Council of Ministers as Head of Government), Provincial (Governor and Chief Minister), and Local (Mayor or Chairperson).',
    article: 'Constitution Part 5 (President), Part 7 (Federal), Part 13 (Provincial) & Part 18 (Local)',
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
      'Federal executive authority pairs the President (Head of State) with the Prime Minister and Council of Ministers (Head of Government), in whom federal executive power is vested under Article 75.',
    article: 'Constitution Part 5 & Part 7 (Arts 61–83)',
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
      'Head of state and supreme commander of the Nepal Army. Elected by an electoral college of federal and provincial legislators, the President appoints the Prime Minister, provincial governors and constitutional office holders, and assents to laws.',
    article: 'Constitution Part 5, Arts 61–73',
    holders: [{ name: 'Ram Chandra Paudel', role: 'President since 13 March 2023' }],
    duties: [
      'Appoint the Prime Minister who commands the confidence of the House of Representatives',
      'Appoint governors, Supreme Court judges and constitutional office holders on recommendation',
      'Assent to bills passed by Federal Parliament and issue ordinances',
      'Supreme command of the Nepal Army and representation of the state abroad',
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
    kind: 'Deputy Head of State',
    summary:
      'Deputy to the President, elected on a joint ticket with the President. Acts as President when that office falls vacant and performs functions assigned by the Constitution or the President.',
    article: 'Constitution Part 5, Arts 67–69',
    holders: [{ name: 'Ram Sahaya Prasad Yadav', role: 'Vice President since 20 March 2023' }],
    stats: [{ label: 'Term', value: '5 years' }],
  },
  {
    id: 'pm',
    title: 'Prime Minister',
    titleNe: 'प्रधानमन्त्री',
    branch: 'executive',
    tier: 'national',
    kind: 'Head of Government',
    summary:
      'Head of government and chair of the Council of Ministers, in which federal executive power is vested. Appointed by the President as the leader of the majority party or coalition in the House of Representatives.',
    article: 'Constitution Part 7, Arts 74–83',
    holders: [
      {
        name: 'Balendra Shah',
        role: 'Prime Minister since 27 March 2026, also Minister of Defence',
        href: `/leadership/${PRIME_MINISTER.leaderId}`,
      },
    ],
    duties: [
      'Lead the Council of Ministers and allocate portfolios among ministers',
      'Direct federal administration, ministries and security agencies',
      'Chair the National Security Council and Constitutional Council',
      'Represent the Government of Nepal domestically and internationally',
    ],
    stats: [
      { label: 'Ministries', value: '17' },
      { label: 'Council', value: 'PM + 16 ministers' },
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
    article: 'Constitution Part 8 (Federal Parliament), Part 17 (State Legislature), Part 19 (Local Legislature)',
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
      'Bicameral federal legislature made up of the House of Representatives and the National Assembly. Bills must pass both chambers and receive presidential assent to become law.',
    article: 'Constitution Part 8',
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
      'The lower house, directly elected for five years through a mixed system: 165 members from single-member constituencies and 110 from party lists. The government is accountable to this chamber.',
    article: 'Constitution Part 8, Art. 84',
    holders: [
      { name: 'Dol Prasad Aryal', role: 'Speaker since 5 April 2026' },
      { name: 'Ruby Kumari Thakur', role: 'Deputy Speaker since 10 April 2026' },
    ],
    duties: [
      'Elect the Speaker and Deputy Speaker and form the government',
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
      'The upper house is a permanent chamber: 56 members are elected by an electoral college in the provinces and 3 are nominated by the President. One third of members turn over every two years, so each member serves a six-year term.',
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
      'Courts interpret the Constitution and laws. The Supreme Court is the highest court; seven High Courts sit in the provinces and 77 District Courts at district level, with benches and local Judicial Committees below.',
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
    id: 'judicial-council',
    title: 'Judicial Council',
    titleNe: 'न्याय परिषद्',
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional council',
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
    article: 'Constitution Parts 12, 21–27 & 29',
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
    branch: 'constitutional',
    tier: 'national',
    kind: 'Constitutional office',
    summary:
      'Chief legal adviser to the Government of Nepal and the officer who conducts cases on behalf of the state, advises on legislative drafting and represents the government in court.',
    article: 'Constitution Part 12, Arts 157–161',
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
    title: 'Federal government',
    titleNe: 'संघीय सरकार',
    branch: 'executive',
    tier: 'national',
    rank: 1,
    kind: 'Federal tier',
    summary:
      'Based in Kathmandu, the federal government includes the President, the Prime Minister and Council of Ministers, the bicameral Federal Parliament, the Supreme Court and constitutional bodies. It handles national defence, foreign affairs, monetary policy and national infrastructure.',
    article: 'Constitution Parts 5 to 11',
    links: [{ label: 'Nepal country page', href: '/nepal' }],
  },
  {
    id: 'provincial-government',
    title: 'Provincial governments',
    titleNe: 'प्रादेशिक सरकारहरू',
    branch: 'state',
    tier: 'provincial',
    rank: 2,
    kind: 'Provincial tier',
    summary:
      'Seven provinces exercise powers listed in the Constitution through an elected Provincial Assembly and a Council of Ministers led by the Chief Minister. A Governor is the constitutional head and a High Court the top provincial court.',
    article: 'Constitution Parts 13 to 17',
    stats: [
      { label: 'Provinces', value: '7' },
      { label: 'Assembly seats', value: String(PROVINCE_TOTAL_SEATS) },
    ],
    holders: PROVINCE_ROWS.map(row => ({
      name: `${row.province}: ${row.cm}`,
      role: `Chief Minister; Governor: ${row.governor}`,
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
      'Executive power in each of the seven provinces is vested in the Provincial Council of Ministers led by the Chief Minister, while the Governor—appointed by the President—serves as constitutional head of the province.',
    article: 'Constitution Part 13, Arts 162–174',
    stats: [{ label: 'Provinces', value: '7' }],
    links: [{ label: 'Provincial profiles', href: '/provinces' }],
  },
  {
    id: 'governor',
    title: 'Governor',
    titleNe: 'प्रदेश प्रमुख',
    branch: 'executive',
    tier: 'provincial',
    kind: 'Provincial Head',
    summary:
      'The constitutional head of each province, appointed by the President for five years. The Governor acts on the advice of the provincial cabinet except in limited discretionary situations such as appointing or dismissing a ministry where no majority is clear.',
    article: 'Constitution Part 13, Art. 163',
    holders: PROVINCE_ROWS.map(row => ({
      name: row.governor,
      role: row.governorNote ? `${row.province} (${row.governorNote.toLowerCase()})` : row.province,
      href: `/provinces/${row.slug}`,
    })),
    duties: [
      'Appoint the Chief Minister who commands confidence in the Provincial Assembly',
      'Summon, prorogue and dissolve the Provincial Assembly on the cabinet recommendation',
      'Assent to provincial bills and issue provincial ordinances',
      'Recommend President rule in the province when constitutional government fails',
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
      'Head of each provincial government, appointed by the Governor as the leader of the party or coalition with a majority in the Provincial Assembly. Chairs the provincial Council of Ministers.',
    article: 'Constitution Part 13, Arts 167 & 168',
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
      'The provincial cabinet, limited to at most 20 per cent of the Provincial Assembly seats including the Chief Minister. Provincial ministries typically cover infrastructure, internal affairs and law, health, education, agriculture, tourism and social development.',
    article: 'Constitution Part 13, Art. 168(9)',
    links: [{ label: 'Provincial government offices', href: '/agencies' }],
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
    article: 'Constitution Part 17, Arts 175 to 183',
    holders: PROVINCE_ROWS.map(row => ({
      name: row.speaker,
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
    title: 'District level',
    titleNe: 'जिल्ला तह',
    branch: 'state',
    tier: 'district',
    rank: 3,
    kind: 'Coordination tier',
    summary:
      'The district is the coordination tier between the province and its local units. It is not an elected third government with its own legislature: federal and provincial offices deliver services in the district beside an elected District Coordination Committee.',
    article: 'Constitution Art. 220',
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
      'An elected district-level committee that coordinates the local units in a district, monitors development programmes and resolves inter-local matters. It has a chairperson, vice-chairperson and members drawn from local unit heads and ward chairs.',
    article: 'Constitution Art. 220',
    duties: [
      'Coordinate the 753 local governments within each district',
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
    rank: 4,
    kind: 'Local tier',
    summary:
      'The third tier of government: 753 local units made up of 6 metropolitan cities, 11 sub-metropolitan cities, 276 municipalities and 460 rural municipalities. Each has an elected executive, an assembly, a Judicial Committee and ward committees.',
    article: 'Constitution Part 18 (Local Executive) and Part 19 (Local Legislature)',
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
    article: 'Constitution Part 18, Arts 214–220',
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
    article: 'Constitution Part 18, Arts 215–216',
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
    article: 'Constitution Part 19, Arts 221–226',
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
    article: 'Constitution Part 19, Art. 222',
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
    rank: 4,
    kind: 'Local judicial',
    summary:
      'A three-member local judicial committee in each of the 753 municipalities, chaired by the Deputy Mayor or Vice-chairperson. It mediates and decides minor local disputes; appeals against its decisions go to the District Court.',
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
      'Chaired by the Prime Minister with the Chief Justice, Speaker, National Assembly Chairperson, Leader of the Opposition, and Deputy Speaker. Recommends appointments of the Chief Justice and heads/members of constitutional bodies.',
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
      'Chaired by the Prime Minister with the Defence, Home, Foreign, and Finance Ministers, Chief Secretary, and Chief of Army Staff. Formulates overall national security policy and recommends Nepal Army mobilization.',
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
      'Nepal comprises seven federal provinces—Koshi, Madhesh, Bagmati, Gandaki, Lumbini, Karnali, and Sudurpashchim—each with an elected Provincial Assembly, cabinet, Governor, and High Court.',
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
    summary: `${row.province} Province has a ${row.seats}-member unicameral Provincial Assembly, led by Chief Minister ${row.cm}, Governor ${row.governor}, and Speaker ${row.speaker}, under the jurisdiction of High Court ${row.highCourt}.`,
    holders: [
      { name: row.cm, role: 'Chief Minister', href: `/provinces/${row.slug}` },
      { name: row.governor, role: row.governorNote ? `Governor (${row.governorNote.toLowerCase()})` : 'Governor' },
      { name: row.speaker, role: 'Speaker, Provincial Assembly' },
    ],
    stats: [
      { label: 'Assembly seats', value: String(row.seats) },
      { label: 'High Court', value: row.highCourt },
    ],
    links: [
      { label: `${row.province} profile`, href: `/provinces/${row.slug}` },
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
    summary:
      'Provincial police command operating under the Ministry of Internal Affairs and Law in coordination with Nepal Police and District Police Offices.',
    services: ['Provincial Policing', 'Highway Safety', 'Criminal Investigation Support'],
  },
  ...[
    { id: 'prov-min-econ', title: 'Economic Affairs & Planning', titleNe: 'आर्थिक मामिला तथा योजना मन्त्रालय', summary: 'Prepares provincial annual budgets, fiscal equalization grants, and provincial development plans.' },
    { id: 'prov-min-home', title: 'Internal Affairs & Law', titleNe: 'आन्तरिक मामिला तथा कानून मन्त्रालय', summary: 'Oversees provincial law drafting, internal security coordination, disaster response, and media affairs.' },
    { id: 'prov-min-infra', title: 'Physical Infrastructure Development', titleNe: 'भौतिक पूर्वाधार विकास मन्त्रालय', summary: 'Builds and maintains provincial highways, bridges, irrigation, and drinking water infrastructure.' },
    { id: 'prov-min-social', title: 'Social Development & Health', titleNe: 'सामाजिक विकास / स्वास्थ्य मन्त्रालय', summary: 'Manages provincial hospitals, secondary education support, youth, sports, and social inclusion.' },
    { id: 'prov-min-agri', title: 'Agriculture, Land & Cooperatives', titleNe: 'कृषि, भूमि व्यवस्था तथा सहकारी मन्त्रालय', summary: 'Runs provincial agricultural extension, livestock programmes, and cooperative regulation.' },
    { id: 'prov-min-forest', title: 'Industry, Tourism & Forests', titleNe: 'उद्योग, पर्यटन, वन तथा वातावरण मन्त्रालय', summary: 'Oversees division forest offices, provincial tourism promotion, and industrial estates.' },
  ].map(item => ({
    ...item,
    branch: 'executive' as OrgBranch,
    tier: 'provincial' as OrgTier,
    kind: 'Provincial ministry',
  })),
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
  'federal-government': 'Sanghiya Sarkar',
  'provincial-government': 'Pradeshik Sarkarharu',
  'provincial-executive': 'Pradesh Karyalaya',
  governor: 'Pradesh Pramukh',
  'chief-minister': 'Pradeshka Pradhanmantri',
  'provincial-ministry': 'Pradesh Mantriparishad',
  'provincial-assembly': 'Pradesh Sabha',
  'district-government': 'Jilla Tah',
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

const ministryTree: OrgTree[] = MINISTRY_IDS.map(id => ({
  id,
  children: MINISTRY_CHILDREN[id]?.length ? MINISTRY_CHILDREN[id] : undefined,
}))

const constitutionalChildren: OrgTree[] = [
  { id: 'constitutional-council' },
  { id: 'election-commission' },
  { id: 'ciaa' },
  { id: 'auditor-general' },
  { id: 'public-service-commission' },
  { id: 'human-rights-commission' },
  { id: 'fiscal-commission' },
  { id: 'attorney-general' },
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

const judiciaryChildren: OrgTree[] = [
  {
    id: 'supreme-court',
    children: [
      { id: 'constitutional-bench' },
      { id: 'special-courts' },
      {
        id: 'high-courts',
        children: [
          {
            id: 'provincial-high-courts',
            children: PROVINCE_ROWS.map(row => ({ id: `high-court-${row.slug}` })),
          },
          {
            id: 'district-courts',
            children: [{ id: 'judicial-committee' }],
          },
        ],
      },
    ],
  },
  { id: 'judicial-council' },
]

const provincialMinistryChildren: OrgTree[] = [
  { id: 'prov-min-econ' },
  { id: 'prov-min-home', children: [{ id: 'province-police' }] },
  { id: 'prov-min-infra' },
  { id: 'prov-min-social' },
  { id: 'prov-min-agri' },
  { id: 'prov-min-forest' },
]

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
  { id: 'loc-urban' },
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
              { id: 'president', children: [{ id: 'vice-president' }] },
              {
                id: 'pm',
                children: [{ id: 'national-security-council' }, ...ministryTree],
              },
            ],
          },
          {
            id: 'provincial-executive',
            children: [
              { id: 'governor' },
              { id: 'chief-minister', children: [{ id: 'provincial-ministry', children: provincialMinistryChildren }] },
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
          { id: 'president', children: [{ id: 'vice-president' }] },
          {
            id: 'pm',
            children: [{ id: 'national-security-council' }, ...ministryTree],
          },
          {
            id: 'parliament',
            children: [{ id: 'hor' }, { id: 'na' }],
          },
          { id: 'supreme-court', children: [{ id: 'constitutional-bench' }, { id: 'special-courts' }] },
          { id: 'constitutional', children: constitutionalChildren },
        ],
      },
      {
        id: 'provincial-government',
        children: [
          { id: 'governor' },
          { id: 'chief-minister', children: [{ id: 'provincial-ministry', children: provincialMinistryChildren }] },
          { id: 'provincial-assembly' },
          { id: 'high-courts', children: PROVINCE_ROWS.map(row => ({ id: `high-court-${row.slug}` })) },
          { id: 'provincial-ppsc' },
          { id: 'seven-provinces', children: PROVINCE_ROWS.map(row => ({ id: `province-${row.slug}` })) },
        ],
      },
      {
        id: 'district-government',
        children: [
          { id: 'dao' },
          { id: 'dcc' },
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
  tier: { label: 'Four tiers', tree: tierTree },
}

export const BRANCH_ORDER: OrgBranch[] = ['executive', 'legislature', 'judiciary', 'constitutional', 'state']

export const DEFAULT_EXPANDED: Record<'branch' | 'tier', string[]> = {
  branch: ['constitution', 'executive', 'federal-executive'],
  tier: ['state-people', 'federal-government', 'provincial-government', 'district-government', 'local-government'],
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
