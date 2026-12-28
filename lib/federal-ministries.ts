type MinistryMetadata = { id: string; titleNe: string; romanNe?: string }

export const MINISTRY_BY_NAME: Record<string, MinistryMetadata> = {
  'Office of the Prime Minister and Council of Ministers': {
    id: 'ministry-opmcm', titleNe: 'प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय', romanNe: 'Pradhanmantri tatha Mantriparishadko Karyalaya',
  },
  'Ministry of Defence': { id: 'ministry-defence', titleNe: 'रक्षा मन्त्रालय', romanNe: 'Raksha Mantralaya' },
  'Ministry of Finance': { id: 'ministry-finance', titleNe: 'अर्थ मन्त्रालय', romanNe: 'Arth Mantralaya' },
  'Ministry of Law, Justice and Parliamentary Affairs': { id: 'ministry-law', titleNe: 'कानून, न्याय तथा संसदीय मामिला मन्त्रालय', romanNe: 'Kanun, Nyaya tatha Sansadiya Mamala Mantralaya' },
  'Ministry of Foreign Affairs': { id: 'ministry-foreign', titleNe: 'परराष्ट्र मन्त्रालय', romanNe: 'Pararashtra Mantralaya' },
  'Ministry of Energy, Water Resources and Irrigation': { id: 'ministry-energy', titleNe: 'ऊर्जा, जलस्रोत तथा सिँचाइ मन्त्रालय', romanNe: 'Urja, Jalsrota tatha Sinchai Mantralaya' },
  'Ministry of Home Affairs': { id: 'ministry-home', titleNe: 'गृह मन्त्रालय', romanNe: 'Griha Mantralaya' },
  'Ministry of Infrastructure Development': { id: 'ministry-infra', titleNe: 'पूर्वाधार विकास मन्त्रालय', romanNe: 'Purvadhar Bikash Mantralaya' },
  'Ministry of Science, Technology and Innovation': { id: 'ministry-science', titleNe: 'विज्ञान, प्रविधि तथा नवप्रवर्तन मन्त्रालय', romanNe: 'Vigyan, Pravidhi tatha Nava-pravartan Mantralaya' },
  'Ministry of Women, Children, Gender and Sexual Minorities and Social Security': { id: 'ministry-women', titleNe: 'महिला, बालबालिका, लैङ्गिक तथा यौनिक अल्पसङ्ख्यक र सामाजिक सुरक्षा मन्त्रालय', romanNe: 'Mahila, Balbalika, Laingik tatha Yaunik Alpasankhyak ra Samajik Suraksha Mantralaya' },
  'Ministry of Land Management, Cooperatives, Federal Affairs and General Administration': { id: 'ministry-land', titleNe: 'भूमि व्यवस्था, सहकारी, संघीय मामिला तथा सामान्य प्रशासन मन्त्रालय', romanNe: 'Bhumi Byabastha, Sahakari, Sanghiya Mamala tatha Samanya Prashasan Mantralaya' },
  'Ministry of Health and Food Safety': { id: 'ministry-health', titleNe: 'स्वास्थ्य तथा खाद्य स्वच्छता मन्त्रालय', romanNe: 'Swasthya tatha Khadya Swachchhata Mantralaya' },
  'Ministry of Education and Sports': { id: 'ministry-education', titleNe: 'शिक्षा तथा खेलकुद मन्त्रालय', romanNe: 'Shiksha tatha Khelkud Mantralaya' },
  'Ministry of Culture, Tourism and Civil Aviation': { id: 'ministry-culture', titleNe: 'संस्कृति, पर्यटन तथा नागरिक उड्डयन मन्त्रालय', romanNe: 'Sanskriti, Paryatan tatha Nagarik Uddyan Mantralaya' },
  'Ministry of Information and Communication': { id: 'ministry-communication', titleNe: 'सूचना तथा सञ्चार मन्त्रालय', romanNe: 'Suchana tatha Sanchar Mantralaya' },
  'Ministry of Agriculture, Forest and Environment': { id: 'ministry-agriculture', titleNe: 'कृषि, वन तथा पर्यावरण मन्त्रालय', romanNe: 'Krishi, Van tatha Paryavaran Mantralaya' },
  'Ministry of Industry, Commerce and Supplies': { id: 'ministry-industry', titleNe: 'उद्योग, वाणिज्य तथा आपूर्ति मन्त्रालय', romanNe: 'Udyog, Banijya tatha Aapurti Mantralaya' },
  'Ministry of Youth, Labour and Employment': { id: 'ministry-youth', titleNe: 'युवा, श्रम तथा रोजगार मन्त्रालय', romanNe: 'Yuva, Shram tatha Rojgar Mantralaya' },
}

// These pages document the portfolio. Individual agencies can have separate legal status.
export const PORTFOLIO_SOURCES: Record<string, string> = {
  'ministry-opmcm': 'https://opmcm.gov.np/content/3/introduction-to-the-office/',
  'ministry-defence': 'https://mod.gov.np/pages/introduction/',
  'ministry-finance': 'https://www.mof.gov.np/pages/office-department/',
  'ministry-law': 'https://www.moljpa.gov.np/about',
  'ministry-foreign': 'https://www.mofa.gov.np/content/1841/mofa-100-days-work-performance/',
  'ministry-energy': 'https://www.moewri.gov.np/pages/introduction-to-the-ministry/',
  'ministry-home': 'https://www.moha.gov.np/en/offices',
  'ministry-infra': 'https://moid.gov.np/',
  'ministry-science': 'https://mosti.gov.np/pages/1/',
  'ministry-women': 'https://www.mowcsc.gov.np/pages/scope-16/',
  'ministry-land': 'https://molcfaga.gov.np/pages/the-bodies-under-1192610527/',
  'ministry-health': 'https://mohp.gov.np/pages/the-departments-under-the-ministry-14/',
  'ministry-education': 'https://moest.gov.np/pages/1007011788/',
  'ministry-culture': 'https://tourism.gov.np/pages/our-working-areas/',
  'ministry-communication': 'https://moic.gov.np/pages/1721009/',
  'ministry-agriculture': 'https://www.moafe.gov.np/',
  'ministry-industry': 'https://moics.gov.np/pages/departments/',
  'ministry-youth': 'https://moyle.gov.np/pages/youth-division/',
}

export const PORTFOLIO_CHANGES: Partial<Record<string, string>> = {
  'ministry-education': 'Sports joined Education under the 2083 rules. Science and technology now belong to the Ministry of Science, Technology and Innovation.',
  'ministry-science': 'Science and technology moved out of Education and now share a portfolio with innovation.',
  'ministry-youth': 'Youth affairs are grouped with labour and employment. Sports moved to Education.',
  'ministry-infra': 'Infrastructure Development brings together transport, urban development and water supply.',
  'ministry-agriculture': 'Agriculture and livestock development now share a ministry with forests and the environment.',
  'ministry-health': 'The health portfolio now includes food safety.',
  'ministry-land': 'Land management and cooperatives now share a ministry with federal affairs and general administration.',
}
