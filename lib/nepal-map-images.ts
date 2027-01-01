import type { Message } from './i18n'

export type NepalArchiveImage = {
  year: string
  title: Message
  description: Message
  alt: Message
  src: string
  preview: string
  previewWidth: number
  previewHeight: number
  credit: string
  sourceUrl: string
  license: 'Public domain' | 'CC BY-SA 4.0' | 'CC BY-SA 3.0'
  licenseUrl: string
}

const base = '/images/historical-maps'
const commons = 'https://commons.wikimedia.org/wiki/File:'
const publicDomain = 'https://creativecommons.org/publicdomain/mark/1.0/'
const ccBySa = 'https://creativecommons.org/licenses/by-sa/4.0/'

export const CURRENT_NEPAL_MAP: NepalArchiveImage = {
  year: '2020',
  title: { en: 'Federal map', ne: 'संघीय नेपालको नक्सा' },
  description: { en: 'Independent illustration of the revised national map published in 2020, showing province and district boundaries. Province names reflect that period.', ne: 'सन् २०२० मा प्रकाशित संशोधित राष्ट्रिय नक्साका आधारमा प्रदेश र जिल्लाको सीमा देखाउने स्वतन्त्र चित्रण। प्रदेशका नाम सोही समयका हुन्।' },
  alt: { en: '2020 map of Nepal showing the seven provinces and their district boundaries, including the revised north-western outline', ne: 'सन् २०२० को संशोधित उत्तरपश्चिमी सीमासहित सात प्रदेश र जिल्लाका सीमा देखाउने नेपालको नक्सा' },
  src: base + '/map-2020.webp',
  preview: base + '/map-2020-preview.webp',
  previewWidth: 720, previewHeight: 360,
  credit: 'Sagarjkhatri',
  sourceUrl: commons + 'New_Map_of_Nepal_District_and_Province.svg',
  license: 'CC BY-SA 4.0', licenseUrl: ccBySa,
}

export const HISTORICAL_NEPAL_MAPS: readonly NepalArchiveImage[] = [
  {
    year: '1819',
    title: { en: 'Gorkha dominions', ne: 'गोरखा राज्यको ऐतिहासिक नक्सा' },
    description: { en: 'Published in Francis Hamilton’s 1819 account, this map depicts the dominions of Gorkha before the Treaty of Sugauli.', ne: 'फ्रान्सिस ह्यामिल्टनको सन् १८१९ को पुस्तकमा प्रकाशित यो नक्साले सुगौली सन्धिअघिको गोरखा राज्यको भूभाग देखाउँछ।' },
    alt: { en: 'Antique map published in 1819, showing the Gorkha dominions, Himalayan ridges, rivers and settlements before the Treaty of Sugauli', ne: 'सुगौली सन्धिअघिको गोरखा राज्य, हिमाली शृङ्खला, नदी र बस्ती देखाउने सन् १८१९ मा प्रकाशित ऐतिहासिक नक्सा' },
    src: base + '/map-1819.webp', preview: base + '/map-1819-preview.webp',
    previewWidth: 720, previewHeight: 263,
    credit: 'W. & D., Edinburgh · Francis Hamilton (1819)',
    sourceUrl: commons + 'Map_of_Greater_Nepal_(with_part_of_ceded_territory).jpg',
    license: 'Public domain', licenseUrl: publicDomain,
  },
  {
    year: '1907',
    title: { en: 'Nepal and part of Tibet', ne: 'नेपाल र तिब्बतको केही भाग' },
    description: { en: 'A Survey of India map published in 1907, with terrain, place names and regional geography from that era.', ne: 'सर्भे अफ इन्डियाले सन् १९०७ मा प्रकाशित गरेको तत्कालीन भूभाग, स्थानका नाम र क्षेत्रीय भूगोल देखाउने नक्सा।' },
    alt: { en: 'Survey of India’s 1907 historical topographic map of Nepal and part of Tibet', ne: 'सर्भे अफ इन्डियाको सन् १९०७ को नेपाल र तिब्बतको केही भागको ऐतिहासिक भौगोलिक नक्सा' },
    src: base + '/map-1907.webp', preview: base + '/map-1907-preview.webp',
    previewWidth: 720, previewHeight: 503,
    credit: 'Survey of India (1907)',
    sourceUrl: commons + '1907_Nepal_with_part_of_Tibet_by_Survey_of_India-1.jpg',
    license: 'Public domain', licenseUrl: publicDomain,
  },
  {
    year: '1952',
    title: { en: 'Districts', ne: 'सन् १९५२ का नेपालका जिल्ला' },
    description: { en: 'A map drawn in 2020 to illustrate the district divisions of Nepal in 1952, before the later zonal system.', ne: 'पछि लागू भएको अञ्चल प्रणालीअघिको सन् १९५२ को जिल्ला विभाजन देखाउन सन् २०२० मा तयार गरिएको नक्सा।' },
    alt: { en: 'Colour map reconstructing Nepal’s 31 district divisions in 1952 with a labelled district list', ne: 'सन् १९५२ का नेपालका ३१ जिल्लाको विभाजन र जिल्लाका नाम देखाउने रङ्गीन पुनर्निर्मित नक्सा' },
    src: base + '/map-1952.webp', preview: base + '/map-1952-preview.webp',
    previewWidth: 720, previewHeight: 439,
    credit: 'Raju Babu (2020 reconstruction)',
    sourceUrl: commons + 'Districts_of_Nepal_in_1952.png',
    license: 'CC BY-SA 4.0', licenseUrl: ccBySa,
  },
  {
    year: '1971',
    title: { en: 'Zones and districts', ne: 'सन् १९७१ का अञ्चल र जिल्ला' },
    description: { en: 'Administrative boundaries as of 1971, adapted in 2022 from the United Nations publication Population of Nepal (1980) with district names added.', ne: 'संयुक्त राष्ट्रसंघको सन् १९८० को जनसङ्ख्या प्रकाशनमा आधारित, सन् २०२२ मा जिल्लाका नाम थपिएको सन् १९७१ को प्रशासनिक नक्सा।' },
    alt: { en: 'Historical map of Nepal’s zones and districts as of 1971, with administrative boundaries and district labels', ne: 'सन् १९७१ का नेपालका अञ्चल, जिल्ला तथा प्रशासनिक सीमा र नाम देखाउने ऐतिहासिक नक्सा' },
    src: base + '/map-1971.webp', preview: base + '/map-1971-preview.webp',
    previewWidth: 720, previewHeight: 430,
    credit: 'Coolsan71 · Population of Nepal (UN, 1980)',
    sourceUrl: commons + 'Zones_and_districts_of_Nepal_in_1971.jpg',
    license: 'CC BY-SA 4.0', licenseUrl: ccBySa,
  },
]

export const HISTORICAL_NEPAL_FLAGS: readonly NepalArchiveImage[] = [
  {
    year: '1928',
    title: { en: 'Green border', ne: 'हरियो किनारा' },
    description: { en: 'Modern reconstruction of a green-bordered flag documented in 1928, with faces on the moon and sun. Its exact adoption date is not established.', ne: 'सन् १९२८ मा अभिलेखित हरियो किनारा र चन्द्र-सूर्यमा अनुहार भएको झन्डाको आधुनिक पुनर्निर्माण। यसको ठ्याक्कै प्रचलन सुरु भएको मिति खुल्दैन।' },
    alt: { en: 'Reconstruction of the Nepal flag documented in 1928: two red pennons with a green border, moon and sun with faces', ne: 'सन् १९२८ मा अभिलेखित नेपालको दुई रातो त्रिकोण, हरियो किनारा र अनुहारसहितको चन्द्र-सूर्य भएको झन्डाको पुनर्निर्माण' },
    src: '/images/historical-flags/flag-1928.webp', preview: '/images/historical-flags/flag-1928-preview.webp',
    previewWidth: 330, previewHeight: 440,
    credit: 'Germenfer · adapted from Orange Tuesday',
    sourceUrl: commons + 'Flag_of_Nepal_(1856-c.1930).svg',
    license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  {
    year: '1939',
    title: { en: 'Blue border', ne: 'नीलो किनारा' },
    description: { en: 'Modern reconstruction of the blue-bordered, face-bearing design recorded by 1939. The emblems were simplified and the proportions standardized in 1962.', ne: 'सन् १९३९ सम्म अभिलेखित नीलो किनारा र अनुहार भएको झन्डाको आधुनिक पुनर्निर्माण। सन् १९६२ मा चिह्न सरल र आकार निश्चित गरिएको थियो।' },
    alt: { en: 'Reconstruction of the Nepal flag documented in 1939: crimson double pennon with blue border and white moon and sun carrying faces', ne: 'सन् १९३९ मा अभिलेखित नीलो किनारा, सिम्रिक दुई त्रिकोण र अनुहारसहितको चन्द्र-सूर्य भएको नेपालको झन्डाको पुनर्निर्माण' },
    src: '/images/historical-flags/flag-1939.webp', preview: '/images/historical-flags/flag-1939-preview.webp',
    previewWidth: 297, previewHeight: 440,
    credit: 'Orange Tuesday · Wikimedia contributors',
    sourceUrl: commons + 'Flag_of_Nepal_(1743–1962).svg',
    license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
]
