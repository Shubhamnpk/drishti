// GENERATED FILE. Do not edit by hand.
// Rebuild with: npx tsx scripts/build-nepal-snapshot.ts
//
// Frozen copy of what /nepal renders for the Council of Ministers and the
// Leadership of Nepal cards: the party tallies, the tier counts and the
// cabinet joins (photo, constituency, seat type, party short label). The page
// reads this instead of importing the whole leadership directory, which is
// around 35,000 local records, so a country page render no longer pays for a
// dataset that only changes at an election or a cabinet reshuffle.
//
// Snapshot taken 2026-12-11. Rerun the script after either changes.

export type NepalTally = { label: string; seats: number; slug: string }

export type NepalCabinetMember = {
  name: string
  portfolio: string
  tookOffice: string
  leaderId: string
  photo: string | null
  area: string | null
  seatType: string | null
  party: string | null
}

export type NepalPrimeMinister = NepalCabinetMember & { alsoHolds: string | null }

export const NEPAL_LEADERSHIP = {
  snapshotDate: '2026-12-11',
  counts: {
    "federal": 275,
    "federalFptp": 165,
    "federalPr": 110,
    "nationalAssembly": 57,
    "nationalAssemblySeats": 59,
    "provincial": 550,
    "provincialFptp": 330,
    "provincialPr": 220,
    "local": 35097,
    "vacant": 6,
    "provincialVacant": 5
  },
  federal: [
    {
      "label": "RSP",
      "seats": 182,
      "slug": "rsp"
    },
    {
      "label": "Nepali Congress",
      "seats": 38,
      "slug": "nepali-congress"
    },
    {
      "label": "UML",
      "seats": 25,
      "slug": "uml"
    },
    {
      "label": "NCP",
      "seats": 17,
      "slug": "ncp"
    },
    {
      "label": "Shram Sanskriti",
      "seats": 7,
      "slug": "shram-sanskriti"
    },
    {
      "label": "RPP",
      "seats": 5,
      "slug": "rpp"
    },
    {
      "label": "Independent",
      "seats": 1,
      "slug": "independent"
    }
  ],
  national: [
    {
      "label": "Nepali Congress",
      "seats": 24,
      "slug": "nepali-congress"
    },
    {
      "label": "NCP",
      "seats": 17,
      "slug": "ncp"
    },
    {
      "label": "UML",
      "seats": 10,
      "slug": "uml"
    },
    {
      "label": "JSP Nepal",
      "seats": 3,
      "slug": "jsp-nepal"
    },
    {
      "label": "Nominated",
      "seats": 2,
      "slug": "nominated"
    },
    {
      "label": "राष्ट्रिय जनमोर्चा",
      "seats": 1,
      "slug": "rastriya-janamorcha"
    }
  ],
  nationalNominated: 2,
  provincial: [
    {
      "label": "Nepali Congress",
      "seats": 175,
      "slug": "nepali-congress"
    },
    {
      "label": "UML",
      "seats": 161,
      "slug": "uml"
    },
    {
      "label": "Maoist Centre",
      "seats": 82,
      "slug": "maoist-centre"
    },
    {
      "label": "RPP",
      "seats": 28,
      "slug": "rpp"
    },
    {
      "label": "NCP",
      "seats": 24,
      "slug": "ncp"
    },
    {
      "label": "JSP Nepal",
      "seats": 20,
      "slug": "jsp-nepal"
    },
    {
      "label": "जनमत पार्टी",
      "seats": 16,
      "slug": "janamat-party"
    },
    {
      "label": "Independent",
      "seats": 12,
      "slug": "independent"
    },
    {
      "label": "लोकतान्त्रिक समाजवादी पार्टी, नेपाल",
      "seats": 12,
      "slug": "loktantrik-samajbadi-party-nepal"
    },
    {
      "label": "नागरिक उन्मुक्ति पार्टी",
      "seats": 12,
      "slug": "citizens-liberation-party"
    },
    {
      "label": "नेपाल मजदुर किसान पार्टी",
      "seats": 3,
      "slug": "nepal-workers-and-peasants-party"
    },
    {
      "label": "हाम्रो नेपाली पार्टी",
      "seats": 2,
      "slug": "hamro-nepali-party"
    },
    {
      "label": "नेपाल समाजवादी पार्टी(एकल चुनाव चिन्ह)",
      "seats": 1,
      "slug": "nepal-samajbadi-party"
    },
    {
      "label": "नेपाल संघीय समाजवादी पार्टी",
      "seats": 1,
      "slug": "nepal-sanghiya-samajbadi-party"
    },
    {
      "label": "राष्ट्रिय जनमोर्चा",
      "seats": 1,
      "slug": "rastriya-janamorcha"
    }
  ],
  local: [
    {
      "label": "Nepali Congress",
      "seats": 13780,
      "slug": "nepali-congress"
    },
    {
      "label": "UML",
      "seats": 11929,
      "slug": "uml"
    },
    {
      "label": "Maoist Centre",
      "seats": 5047,
      "slug": "maoist-centre"
    },
    {
      "label": "JSP Nepal",
      "seats": 1549,
      "slug": "jsp-nepal"
    },
    {
      "label": "NCP",
      "seats": 987,
      "slug": "ncp"
    },
    {
      "label": "लोकतान्त्रिक समाजवादी पार्टी, नेपाल",
      "seats": 581,
      "slug": "loktantrik-samajbadi-party-nepal"
    },
    {
      "label": "Independent",
      "seats": 386,
      "slug": "independent"
    },
    {
      "label": "RPP",
      "seats": 305,
      "slug": "rpp"
    },
    {
      "label": "राष्ट्रिय जनमोर्चा",
      "seats": 159,
      "slug": "rastriya-janamorcha"
    },
    {
      "label": "नागरिक उन्मुक्ति पार्टी",
      "seats": 99,
      "slug": "citizens-liberation-party"
    },
    {
      "label": "जनमत पार्टी",
      "seats": 96,
      "slug": "janamat-party"
    },
    {
      "label": "नेपाल मजदुर किसान पार्टी",
      "seats": 85,
      "slug": "nepal-workers-and-peasants-party"
    },
    {
      "label": "जनता प्रगतिशिल पार्टी, नेपाल",
      "seats": 22,
      "slug": "janata-pragatishil-party-nepal"
    },
    {
      "label": "तराइ-मधेश लोकतान्त्रिक पार्टी",
      "seats": 12,
      "slug": "tarai-madhesh-loktantrik-party"
    },
    {
      "label": "विवेकशील साझा पार्टी",
      "seats": 11,
      "slug": "bibekshil-sajha-party"
    },
    {
      "label": "नेपाल जनता पार्टी",
      "seats": 10,
      "slug": "nepal-janata-party"
    },
    {
      "label": "संघीय लोकतान्त्रिक राष्ट्रिय मञ्च",
      "seats": 9,
      "slug": "sanghiya-loktantrik-rastriya-manch"
    },
    {
      "label": "नेपाल लोकतान्त्रिक पार्टी",
      "seats": 7,
      "slug": "nepal-loktantrik-party"
    },
    {
      "label": "राष्ट्रिय जनमुक्ति पार्टी",
      "seats": 7,
      "slug": "rastriya-janamukti-party"
    },
    {
      "label": "बहुजन शक्ति पार्टी",
      "seats": 6,
      "slug": "bahujan-shakti-party"
    },
    {
      "label": "बहुजन एकता पार्टी नेपाल",
      "seats": 5,
      "slug": "bahujan-ekta-party-nepal"
    },
    {
      "label": "नेपाल सुशासन पार्टी",
      "seats": 4,
      "slug": "nepal-sushasan-party"
    },
    {
      "label": "नेपाल सद्भावना पार्टी",
      "seats": 1,
      "slug": "nepal-sadbhawana-party"
    }
  ],
} as const

export const NEPAL_CABINET = {
  asOf: '9 December 2026',
  source: 'https://opmcm.gov.np/pages/ministers-pages-23/',
  pm: {
    "name": "Balendra Shah",
    "portfolio": "Prime Minister",
    "tookOffice": "27 March 2026",
    "leaderId": "hor-2082-4-5",
    "photo": "/images/leaders/339653.jpg",
    "area": "Jhapa 5",
    "seatType": "MP",
    "party": "RSP",
    "alsoHolds": "Minister of Defence"
  } as NepalPrimeMinister,
  ministers: [
    {
      "name": "Dr. Swarnim Wagle",
      "portfolio": "Minister of Finance",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-40-1",
      "photo": "/images/leaders/340905.jpg",
      "area": "Tanahu 1",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Sobita Gautam",
      "portfolio": "Minister of Law, Justice and Parliamentary Affairs",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-35-3",
      "photo": "/images/leaders/341145.jpg",
      "area": "Chitawan 3",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Shishir Khanal",
      "portfolio": "Minister of Foreign Affairs",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-26-6",
      "photo": "/images/leaders/342290.jpg",
      "area": "Kathmandu 6",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Biraj Bhakta Shrestha",
      "portfolio": "Minister of Energy, Water Resources and Irrigation",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-26-8",
      "photo": "/images/leaders/340972.jpg",
      "area": "Kathmandu 8",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Sudan Gurung",
      "portfolio": "Minister of Home Affairs",
      "tookOffice": "9 June 2026",
      "leaderId": "hor-2082-36-1",
      "photo": "/images/leaders/340913.jpg",
      "area": "Gorkha 1",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Sunil Lamsal",
      "portfolio": "Minister of Infrastructure Development",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-46-1",
      "photo": "/images/leaders/340189.jpg",
      "area": "Rupandehi 1",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Mahabir Pun",
      "portfolio": "Minister of Science, Technology and Innovation",
      "tookOffice": "9 June 2026",
      "leaderId": "hor-2082-49-1",
      "photo": "/images/leaders/339417.jpg",
      "area": "Myagdi 1",
      "seatType": "MP",
      "party": "Independent"
    },
    {
      "name": "Sita Badi",
      "portfolio": "Minister of Women, Children, Gender and Sexual Minorities and Social Security",
      "tookOffice": "27 March 2026",
      "leaderId": "pr-2082-3940",
      "photo": "/images/leaders/pr-3940.jpg",
      "area": "Surkhet",
      "seatType": "PR MP",
      "party": "RSP"
    },
    {
      "name": "Pratibha Rawal",
      "portfolio": "Minister of Land Management, Cooperatives, Federal Affairs and General Administration",
      "tookOffice": "27 March 2026",
      "leaderId": "pr-2082-3977",
      "photo": "/images/leaders/pr-3977.jpg",
      "area": "Kanchanpur",
      "seatType": "PR MP",
      "party": "RSP"
    },
    {
      "name": "Nisha Mehta",
      "portfolio": "Minister of Health and Food Safety",
      "tookOffice": "27 March 2026",
      "leaderId": "pr-2082-3811",
      "photo": "/images/leaders/pr-3811.jpg",
      "area": "Sunsari",
      "seatType": "PR MP",
      "party": "RSP"
    },
    {
      "name": "Sasmit Pokharel",
      "portfolio": "Minister of Education and Sports",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-26-5",
      "photo": "/images/leaders/340670.jpg",
      "area": "Kathmandu 5",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Khadak Raj Paudel",
      "portfolio": "Minister of Culture, Tourism and Civil Aviation",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-39-1",
      "photo": "/images/leaders/339553.jpg",
      "area": "Kaski 1",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Dr. Bikram Timilsina",
      "portfolio": "Minister of Information and Communication",
      "tookOffice": "27 March 2026",
      "leaderId": "hor-2082-25-1",
      "photo": "/images/leaders/340093.jpg",
      "area": "Nuwakot 1",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Geeta Chaudhary",
      "portfolio": "Minister of Agriculture, Forests and Environment",
      "tookOffice": "27 March 2026",
      "leaderId": "pr-2082-3766",
      "photo": "/images/leaders/pr-3766.jpg",
      "area": "Kanchanpur",
      "seatType": "PR MP",
      "party": "RSP"
    },
    {
      "name": "Deepak Kumar Sah",
      "portfolio": "Minister of Industry, Commerce and Supplies",
      "tookOffice": "10 September 2026",
      "leaderId": "hor-2082-10-4",
      "photo": "/images/leaders/340603.jpg",
      "area": "Sunsari 4",
      "seatType": "MP",
      "party": "RSP"
    },
    {
      "name": "Ramjee Yadav",
      "portfolio": "Minister of Youth, Labour and Employment",
      "tookOffice": "10 April 2026",
      "leaderId": "hor-2082-15-2",
      "photo": "/images/leaders/339852.jpg",
      "area": "Saptari 2",
      "seatType": "MP",
      "party": "RSP"
    }
  ] as NepalCabinetMember[],
}
