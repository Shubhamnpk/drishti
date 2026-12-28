// Portfolios are separate from minister appointments. One minister may hold several.
type Portfolio = [english: string, nepali: string]
const finance: Portfolio = ['Economic Affairs and Planning', 'आर्थिक मामिला तथा योजना']
const economic: Portfolio = ['Economic Affairs', 'आर्थिक मामिला']
const internal: Portfolio = ['Internal Affairs and Law', 'आन्तरिक मामिला तथा कानून']
const agriculture: Portfolio = ['Land Management, Agriculture and Cooperatives', 'भूमि व्यवस्था, कृषि तथा सहकारी']
const development: Portfolio = ['Physical Infrastructure Development', 'भौतिक पूर्वाधार विकास']
const social: Portfolio = ['Social Development', 'सामाजिक विकास']
const health: Portfolio = ['Health', 'स्वास्थ्य']
const forests: Portfolio = ['Forests and Environment', 'वन तथा वातावरण']
const tourism: Portfolio = ['Industry, Tourism, Forests and Environment', 'उद्योग, पर्यटन, वन तथा वातावरण']
const water: Portfolio = ['Energy, Water Resources and Drinking Water', 'ऊर्जा, जलस्रोत तथा खानेपानी']

export const PROVINCIAL_PORTFOLIOS: Record<string, {
  source: string
  note?: string
  rows: Portfolio[]
}> = {
  koshi: {
    source: 'https://koshi.gov.np/',
    rows: [
      internal, finance, development, health, social,
      ['Industry, Agriculture and Cooperatives', 'उद्योग, कृषि तथा सहकारी'],
      ['Drinking Water, Irrigation and Energy', 'खानेपानी, सिंचाइ तथा ऊर्जा'],
      ['Tourism, Forests and Environment', 'पर्यटन, वन तथा वातावरण'],
    ],
  },
  madhesh: {
    source: 'https://mossw.madhesh.gov.np/uploads/mossw/downloadfile/file_1710230013.pdf#page=3',
    note: 'The published 2080 allocation schedule is shown here. A proposed merger of ministries has not been confirmed in a replacement schedule.',
    rows: [
      ['Home, Communications and Law', 'गृह, सञ्चार तथा कानून'],
      ['Finance', 'अर्थ'],
      ['Sports and Social Welfare', 'खेलकुद तथा समाज कल्याण'],
      ['Education and Culture', 'शिक्षा तथा संस्कृति'],
      ['Health and Population', 'स्वास्थ्य तथा जनसंख्या'],
      development,
      ['Energy, Irrigation and Drinking Water', 'ऊर्जा, सिंचाइ तथा खानेपानी'],
      forests,
      ['Industry, Commerce and Tourism', 'उद्योग, वाणिज्य तथा पर्यटन'],
      ['Labour and Transport', 'श्रम तथा यातायात'],
      agriculture,
    ],
  },
  bagmati: {
    source: 'https://ocmcm.bagamati.gov.np/pages/ministeriality-establishment/',
    rows: [
      ['Internal Affairs, Law and Cooperatives', 'आन्तरिक मामिला, कानून तथा सहकारी'],
      finance, ['Health and Social Development', 'स्वास्थ्य तथा सामाजिक विकास'], development,
      ['Drinking Water, Energy and Irrigation', 'खानेपानी, ऊर्जा तथा सिँचाइ'],
      ['Industry, Tourism, Labour and Transport', 'उद्योग, पर्यटन, श्रम तथा यातायात'],
      ['Agriculture, Livestock, Forests and Environment', 'कृषि, पशुपन्छी, वन तथा वातावरण'],
    ],
  },
  gandaki: {
    source: 'https://ocmcm.gandaki.gov.np/ministries',
    rows: [
      economic, development, health, water, forests,
      ['Industry, Tourism and Transport Management', 'उद्योग, पर्यटन तथा यातायात व्यवस्था'],
      ['Agriculture, Land Management and Cooperatives', 'कृषि, भूमि व्यवस्था तथा सहकारी'],
      ['Social Development, Youth and Sports', 'सामाजिक विकास, युवा तथा खेलकुद'],
    ],
  },
  lumbini: {
    source: 'https://ocmcm.lumbini.gov.np/pages/minister-council',
    rows: [
      finance, health, social, development,
      ['Forests, Environment and Tourism', 'वन, वातावरण तथा पर्यटन'],
      ['Urban Development, Energy, Irrigation and Drinking Water', 'शहरी विकास, ऊर्जा, सिँचाइ तथा खानेपानी'],
      ['Internal Affairs, Law, Industry and Transport', 'आन्तरिक मामिला, कानून, उद्योग तथा यातायात'],
      ['Agriculture, Land Management and Cooperatives', 'कृषि, भूमि व्यवस्था तथा सहकारी'],
    ],
  },
  karnali: {
    source: 'https://moial.karnali.gov.np/np/images/publication/350_%E0%A4%95%E0%A4%B0%E0%A5%8D%E0%A4%A3%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A6%E0%A5%87%E0%A4%B6%20%E0%A4%95%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%AF%E0%A4%B5%E0%A4%BF%E0%A4%AD%E0%A4%BE%E0%A4%9C%E0%A4%A8%20%E0%A4%A8%E0%A4%BF%E0%A4%AF%E0%A4%AE%E0%A4%BE%E0%A4%B5%E0%A4%B2%E0%A5%80%20%E0%A4%B8%E0%A4%82%E0%A4%B6%E0%A5%8B%E0%A4%A7%E0%A4%A8%20%E0%A4%B8%E0%A4%82%E0%A4%96%E0%A5%8D%E0%A4%AF%E0%A4%BE%201%202080.pdf#page=2',
    note: 'Based on Schedule 1 of the provincial allocation rules published in 2080 BS.',
    rows: [
      internal, finance, tourism, agriculture, social,
      ['Physical Infrastructure and Urban Development', 'भौतिक पूर्वाधार तथा सहरी विकास'],
      ['Water Resources and Energy Development', 'जलस्रोत तथा ऊर्जा विकास'],
    ],
  },
  sudurpashchim: {
    source: 'https://ocmcm.sudurpashchim.gov.np/pages/focal-formation-25/',
    rows: [social, tourism, economic, development, agriculture, internal],
  },
}

