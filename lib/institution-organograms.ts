export const ORGANOGRAM_PATH = '/leadership/organogram'

export const ORGANOGRAM_PAGES = [
  { slug: 'state', title: 'State', href: ORGANOGRAM_PATH },
  { slug: 'nepal-police', title: 'Nepal Police', href: `${ORGANOGRAM_PATH}/nepal-police` },
  { slug: 'nepal-army', title: 'Nepal Army', href: `${ORGANOGRAM_PATH}/nepal-army` },
] as const

export type OrganogramPage = (typeof ORGANOGRAM_PAGES)[number]
export type InstitutionSlug = Exclude<OrganogramPage['slug'], 'state'>

type Source = { title: string; href: string }
type Office = { id?: string; title: string; nepali?: string; summary?: string; href?: string }
type Branch = Office & { id: string; offices: readonly Office[]; source: Source }

export type InstitutionOrganogram = {
  title: string
  nepali: string
  description: string
  oversight: Office & { relationship: string; source: Source }
  leader: Office & { holder: string; source: Source }
  image: { src: string; width: number; height: number; alt: string; author: string; source: string; license: Source }
  branches: readonly Branch[]
  notes?: { title: string; body: string; source: Source }
}

const constitution = 'https://aaorampur.moha.gov.np/upload/1a68c67a86f780513d61357d9d6149fd/files/Constitution_of_Nepal_English_with_1st_Amendment_2_0%281%29.pdf'
const policeDirectory = 'https://www.nepalpolice.gov.np/ne/structure/departments/'
const policeSecretariat = 'https://nepalpolice.gov.np/igp-secretariat/'
const valleyPolice = 'https://ktmvalley.nepalpolice.gov.np/about-us/introduction/'
const armyDivisions = 'https://en.himalpress.com/na-names-commander-of-all-eight-divisions/'

const provinceOffices = [
  ['Koshi', 'कोशी', 'koshi'],
  ['Madhesh', 'मधेश', 'madhesh'],
  ['Bagmati', 'बागमती', 'bagmati'],
  ['Gandaki', 'गण्डकी', 'gandaki'],
  ['Lumbini', 'लुम्बिनी', 'lumbini'],
  ['Karnali', 'कर्णाली', 'karnali'],
  ['Sudurpashchim', 'सुदूरपश्चिम', 'sudurpashchim'],
] as const

export const INSTITUTION_ORGANOGRAMS: Record<InstitutionSlug, InstitutionOrganogram> = {
  'nepal-police': {
    title: 'Nepal Police',
    nepali: 'नेपाल प्रहरी',
    description: 'Explore Police Headquarters, its departments and specialist bureaus, and how Nepal Police coordinates with provincial and local offices.',
    oversight: {
      title: 'Ministry of Home Affairs',
      nepali: 'गृह मन्त्रालय',
      relationship: 'Federal oversight',
      source: { title: 'Constitution of Nepal, Article 268', href: `${constitution}#page=198` },
    },
    leader: {
      title: 'Inspector General of Police',
      nepali: 'प्रहरी महानिरीक्षक',
      holder: 'Dr Manoj Kumar K.C.',
      summary: 'Heads Nepal Police from Police Headquarters.',
      source: { title: 'Inspector General’s official profile', href: 'https://www.nepalpolice.gov.np/ne/about-us/about-igp/' },
    },
    image: {
      src: '/images/organogram/nepal-police.jpg',
      width: 250,
      height: 268,
      alt: 'Embroidered Nepal Police insignia',
      author: 'Dickelbers',
      source: 'https://commons.wikimedia.org/wiki/File:Nepal_police_patch_02.jpg',
      license: { title: 'CC BY-SA 3.0', href: 'https://creativecommons.org/licenses/by-sa/3.0/' },
    },
    branches: [
      {
        id: 'departments',
        title: 'Headquarters departments',
        nepali: 'प्रधान कार्यालयका विभागहरू',
        summary: 'The five departments listed by Nepal Police, each led by an Additional Inspector General.',
        offices: [
          { title: 'Human Resource Development Department', nepali: 'मानवश्रोत विकास विभाग', summary: 'Personnel development and training.' },
          { title: 'Province Coordination Department', nepali: 'प्रदेश समन्वय विभाग', summary: 'Coordinates with the seven Provincial Police Offices.', href: 'https://pcd.nepalpolice.gov.np/about-us/introduction/' },
          { title: 'Administration Department', nepali: 'प्रशासन विभाग', summary: 'Administration, finances and institutional resources.', href: 'https://admin.nepalpolice.gov.np/' },
          { title: 'Operations Department', nepali: 'कार्य विभाग', summary: 'Coordination of police operations and public safety.', href: 'https://operation.nepalpolice.gov.np/' },
          { title: 'Crime Investigation Department', nepali: 'अपराध अनुसन्धान विभाग', summary: 'Crime investigation policy, support and supervision.', href: 'https://cid.nepalpolice.gov.np/' },
        ],
        source: { title: 'Nepal Police department directory', href: policeDirectory },
      },
      {
        id: 'secretariat',
        title: 'Inspector General’s Secretariat',
        nepali: 'प्रहरी महानिरीक्षकको सचिवालय',
        summary: 'Selected offices that Nepal Police lists under the Secretariat.',
        offices: [
          { title: 'Nepal Police Hospital', nepali: 'नेपाल प्रहरी अस्पताल', href: 'https://nph.nepalpolice.gov.np/' },
          { title: 'Research, Planning and Development Directorate', nepali: 'अन्वेषण योजना तथा विकास निर्देशनालय' },
          { title: 'Nepal Police Music School', nepali: 'नेपाल प्रहरी संगीत विद्यालय' },
        ],
        source: { title: 'Inspector General’s Secretariat directory', href: policeSecretariat },
      },
      {
        id: 'bureaus',
        title: 'Specialist bureaus',
        nepali: 'विशेष व्यूरोहरू',
        summary: 'Dedicated investigation offices listed in the Nepal Police directory.',
        offices: [
          { title: 'Central Investigation Bureau', nepali: 'केन्द्रीय अनुसन्धान व्यूरो', href: 'https://cib.nepalpolice.gov.np/' },
          { title: 'Cyber Bureau', nepali: 'साइबर व्यूरो', href: 'https://cyberbureau.nepalpolice.gov.np/' },
          { title: 'Narcotics Control Bureau', nepali: 'लागु औषध नियन्त्रण व्यूरो', href: 'https://ncb.nepalpolice.gov.np/' },
          { title: 'Anti-Human Trafficking Bureau', nepali: 'मानव बेचबिखन अनुसन्धान व्यूरो', href: 'https://ahtb.nepalpolice.gov.np/' },
        ],
        source: { title: 'Nepal Police office directory', href: policeDirectory },
      },
      {
        id: 'provinces',
        title: 'Provincial police offices',
        nepali: 'प्रदेश प्रहरी कार्यालयहरू',
        summary: 'The Province Coordination Department works with these seven offices. District, area and local police offices deliver services closer to residents.',
        offices: provinceOffices.map(([province, nepali, subdomain]) => ({
          title: `${province} Province Police Office`,
          nepali: `${nepali} प्रदेश प्रहरी कार्यालय`,
          href: `https://${subdomain}.nepalpolice.gov.np/`,
        })),
        source: { title: 'Province Coordination Department', href: 'https://pcd.nepalpolice.gov.np/about-us/introduction/' },
      },
      {
        id: 'local-offices',
        title: 'District and local police',
        nepali: 'जिल्ला तथा स्थानीय प्रहरी',
        summary: 'District, area and post-level offices provide policing services. Office leadership depends on the unit and appointment.',
        offices: [
          { title: 'District Police Offices', nepali: 'जिल्ला प्रहरी कार्यालयहरू' },
          { title: 'Area Police Offices', nepali: 'इलाका प्रहरी कार्यालयहरू' },
          { title: 'Police Posts', nepali: 'प्रहरी चौकीहरू' },
        ],
        source: { title: 'Nepal Police and State Police structure', href: 'https://karnali.nepalpolice.gov.np/media/filer_public/ad/81/ad816d1f-9029-4957-9ebc-8ed0de845580/111.pdf#page=85' },
      },
      {
        id: 'valley',
        title: 'Kathmandu Valley police',
        nepali: 'काठमाडौं उपत्यका प्रहरी',
        summary: 'The Kathmandu Valley Police Office covers Kathmandu, Lalitpur and Bhaktapur. Its chief reports to the Inspector General.',
        offices: [
          { title: 'Kathmandu Valley Police Office', nepali: 'काठमाडौं उपत्यका प्रहरी कार्यालय', href: valleyPolice },
          { title: 'Kathmandu Valley Traffic Police Office', nepali: 'काठमाडौं उपत्यका ट्राफिक प्रहरी कार्यालय', href: 'https://traffic.nepalpolice.gov.np/' },
        ],
        source: { title: 'Kathmandu Valley Police Office profile', href: valleyPolice },
      },
    ],
  },
  'nepal-army': {
    title: 'Nepal Army',
    nepali: 'नेपाली सेना',
    description: 'Explore the Army’s constitutional leadership, headquarters, regional divisions and public-facing institutions.',
    oversight: {
      title: 'President of Nepal',
      nepali: 'नेपालका राष्ट्रपति',
      relationship: 'Supreme Commander-in-Chief',
      source: { title: 'Constitution of Nepal, Article 267', href: `${constitution}#page=197` },
    },
    leader: {
      title: 'Chief of Army Staff',
      nepali: 'प्रधान सेनापति',
      holder: 'General Ashok Raj Sigdel',
      summary: 'Heads the Nepal Army at Army Headquarters.',
      source: { title: 'Nepali Army leadership announcement', href: 'https://www.nepalarmy.mil.np/press-release/2724' },
    },
    image: {
      src: '/images/organogram/nepal-army.png',
      width: 250,
      height: 288,
      alt: 'Coat of arms of the Nepali Army',
      author: 'Nepali Army',
      source: 'https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_the_Nepali_Army.svg',
      license: { title: 'CC BY 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' },
    },
    branches: [
      {
        id: 'headquarters',
        title: 'Army Headquarters',
        nepali: 'सैनिक मुख्यालय',
        summary: 'Central leadership and administration.',
        offices: [{ id: 'vice-chief', title: 'Vice Chief of Army Staff', summary: 'Senior deputy to the Chief of Army Staff. The Army identifies the officeholder as a Lieutenant General in its August 2026 release.' }],
        source: { title: 'Nepali Army announcement naming both offices', href: 'https://www.nepalarmy.mil.np/press-release/2723' },
      },
      {
        id: 'divisions',
        title: 'Regional divisions',
        nepali: 'पृतनाहरू',
        summary: 'The eight-division model was restored in September 2022. Public Army events in 2026 still identify the Eastern and Central divisions.',
        offices: [
          { title: 'Eastern Division' },
          { title: 'Mid-Eastern Division' },
          { title: 'Valley Division' },
          { title: 'Central Division', href: 'https://www.spotlightnepal.com/2026/12/03/nepali-army-capable-facing-challenges-chief-army-staff/' },
          { title: 'Western Division' },
          { title: 'Mid-Western Division' },
          { title: 'North-Western Division' },
          { title: 'Far-Western Division' },
        ],
        source: { title: 'Restoration of the eight-division structure', href: armyDivisions },
      },
      {
        id: 'institutions',
        title: 'Education and welfare',
        nepali: 'शिक्षा तथा कल्याण',
        summary: 'Selected institutions associated with the Nepal Army.',
        offices: [
          { title: 'Nepali Army Command and Staff College', summary: 'Professional education for military officers.' },
          { title: 'Nepali Military Academy', summary: 'Initial education for officer cadets.' },
          { title: 'Nepali Army Welfare Board', summary: 'Welfare programmes for serving and retired personnel and their families.', href: 'https://en.himalpress.com/army-capable-of-addressing-present-future-challenges-coas-sigdel/' },
        ],
        source: { title: 'Nepali Army Command and Staff College visit', href: 'https://indembkathmandu.gov.in/media-detail/956' },
      },
    ],
    notes: {
      title: 'Civilian oversight',
      body: 'The Ministry of Defence oversees defence administration and policy. The National Security Council advises the Council of Ministers on national security and defence under Article 266.',
      source: { title: 'Ministry of Defence mandate', href: 'https://mod.gov.np/pages/introduction/' },
    },
  },
}

export function getInstitutionOrganogram(slug: string) {
  return ORGANOGRAM_PAGES.find((page): page is OrganogramPage & { slug: InstitutionSlug } =>
    page.slug !== 'state' && page.slug === slug)
}
