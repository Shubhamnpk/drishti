import type { Company, Project, Source } from './types'
import { financialRecords } from './financials/records'
import { companyProfiles } from './companies/profiles'

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function projectProgressLabel(project: Pick<Project, 'progress'>): string {
  return project.progress == null ? 'Not reported' : `${project.progress}%`
}

export function companySlug(c: Company): string {
  return slugify(c.name)
}

export function projectSlug(p: Project): string {
  return slugify(p.name)
}

type CompanyRegistry = Omit<Company, 'year' | 'revenue' | 'result' | 'resultType' | 'quarters' | 'annualFinancials' | 'publicFundFinancials' | 'financialFilings'>

// Financial figures live in lib/financials/records.json, one compact record per company keyed by slug.
const companyRegistry: CompanyRegistry[] = [
  {
    "name": "Nepal Electricity Authority",
    "sector": "Energy & utilities",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/nepal-electricity-authority.webp",
    "note": "The FY 2082/83 NEA annual report is provisional and subject to audit. It reports NPR 166.034B total income, NPR 148.625B electricity-sales revenue, and NPR 5.04B profit before tax; the latest profile figures use total income and pre-tax profit, not audited net profit. On 8 Dec 2026, the NEA board decided to open the Power Purchase Agreement (PPA) process for hydropower projects up to 10 MW (ShareSansar: https://www.sharesansar.com/newsdetail/ppa-opened-for-hydropower-projects-of-up-to-10-megawatts-2026-12-08)."
  },
  {
    "name": "Nepal Telecom",
    "sector": "Telecommunications",
    "ownership": "91.50% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF 2083 review / Nepal Telecom audited statements",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/nepal-telecom.webp",
    "note": "Ministry review gives operating income and net result for FY 2081/82; the standalone audited profit is NPR 6.007B. Government owns 91.50%. For FY 2082/83, the board proposed a Rs. 32 per share cash dividend on Rs. 18B paid-up capital and called the 19th AGM for 28 Poush 2083 (book closure 18-28 Poush; ShareSansar, 22 Dec 2026: https://www.sharesansar.com/newsdetail/nepal-doorsanchar-company-ntc-calls-19th-agm-whens-the-book-closure-for-rs-32-per-share-cash-dividend-2026-12-22). Nepal Telecom's official notice confirms the 19th AGM date as 12 Jan 2027 (https://www.ntc.net.np/post/19th-agm-nepal-telecom). On 28 Dec 2026 the communications minister instructed the operator to improve service access across Sudurpaschim within a year, including wireless coverage, tower expansion and a technical assessment; this is a direction, not completed expansion (RSS in The Rising Nepal: https://www.risingnepaldaily.com/news/90351)."
  },
  {
    "name": "Citizen Investment Trust",
    "sector": "Financial services",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of PEs",
    "sourceUrl": "https://mof.gov.np/",
    "logo": "/logos/companies/citizen-investment-trust.webp",
    "note": "Among the five most profitable public enterprises in the MoF FY 2022/23 review. For FY 2082/83, CIT declared a 12.75% dividend proposal (8.75% cash dividend and 4% bonus shares; ShareSansar, 23 Dec 2026: https://www.sharesansar.com/eventdetail/dividend-declaration-cit-2026-12-23)."
  },
  {
    "name": "Rastriya Banijya Bank",
    "sector": "Banking & finance",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "RBB Q4 FY 2082/83 unaudited statements / MoF 2083 review",
    "sourceUrl": "https://www.rbb.com.np/uploads/images/report/1788260023-497769.pdf",
    "logo": "/logos/companies/rastriya-banijya-bank.webp",
    "note": "Unaudited Q4 FY 2082/83 statements report NPR 15.12B consolidated total operating income and NPR 4.56B net profit (EPS NPR 29.18). The Q1 FY 2083/84 Basel III disclosure reports CAR 11.53% and Gross NPA 3.89%. MoF FY 2081/82 figures remain in the annual history. On 23 Dec 2026, RBB called its 21st AGM for 29 Poush 2083 / 13 Jan 2027 (book closure 18 Poush / 2 Jan 2027; Merolagani: https://merolagani.com/AnnouncementDetail.aspx?id=69206) and signed a tripartite MoU with IEDI and DCGF to disburse collateral-free startup loans of NPR 500k-2M at 3% interest (Nepal News: https://english.nepalnews.com/s/business/nepal-news-evening-economic-brief-december-23-2026/)."
  },
  {
    "name": "Nepal Oil Corporation",
    "sector": "Trade & supply",
    "ownership": "99.46% Government of Nepal; 0.54% other state-owned enterprises",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083 / NOC audited statements",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/nepal-oil-corporation.webp",
    "note": "FY 2081/82 Ministry table. NOC financial statements separately describe 99.46% direct government ownership and 0.54% other state-owned enterprises, whereas the Ministry ownership table reports 100% government. These are distinct disclosures, not a confirmed shareholding change. Revenue is operating income, not profit; high turnover reflects petroleum trading."
  },
  {
    "name": "Salt Trading Corporation",
    "sector": "Trade & supply",
    "operatingStatus": "Operating",
    "source": "STC 59th Annual Report FY 2081/82 (separate financial statements)",
    "sourceUrl": "https://stcnepal.com/wp-content/uploads/2026/06/AAgm-Salt-2083-Jestha-for-website.pdf",
    "logo": "/logos/companies/salt-trading-corporation.webp",
    "note": "Public-private supplier and trader of salt, fertilizer and essential goods. The 59th annual report (published 3 Jun 2026) reports FY 2081/82 revenue from operations of NPR 9.38B, net profit NPR 63.25M and paid-up share capital NPR 320.72M at year-end. These are separate financial statements, not the consolidated group. Note 15.3 distinguishes the approved but not yet distributed FY 2080/81 cash dividend of NPR 32.02M from profit. The official unaudited FY 2082/83 fourth-quarter statement was published 14 Aug 2026; the audited annual comparison remains the headline.",
    "ownership": "11.59% Government of Nepal; 9.67% Food Management and Trading Company; 78.74% general public (FY 2081/82 shareholding summary)"
  },
  {
    "name": "Deposit and Credit Guarantee Fund",
    "sector": "Financial services",
    "operatingStatus": "Operating",
    "source": "DCGF unaudited 4th-quarter financial statement, FY 2082/83",
    "sourceUrl": "https://dcgf.gov.np/uploads/report/1787132325_1.%20Final%20DCGF%204th%20Quarter%20Financial.pdf",
    "logo": "/logos/companies/deposit-and-credit-guarantee-fund.webp",
    "note": "The official unaudited Q4 statement reports full-year net profit after tax of NPR 3,906,693,887 (about NPR 3.91B) and operating income of NPR 4,817,393,558 (about NPR 4.82B) for FY 2082/83. Q4 alone net profit was NPR 1,025,098,664 (about NPR 1.03B). On 23 Dec 2026, DCGF signed a tripartite MoU with IEDI and Rastriya Banijya Bank to insure collateral-free startup loans of NPR 500k-2M under the national startup loan programme (Nepal News: https://english.nepalnews.com/s/business/nepal-news-evening-economic-brief-december-23-2026/)."
  },
  {
    "name": "Civil Aviation Authority of Nepal",
    "sector": "Aviation",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/civil-aviation-authority-of-nepal.webp",
    "note": "Latest Ministry operating income and net profit. CAAN remains among the leading contributors to accumulated PE profits, though annual results can vary."
  },
  {
    "name": "Nepal Airlines Corporation",
    "sector": "Transport",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of PEs",
    "sourceUrl": "https://mof.gov.np/",
    "logo": "/logos/companies/nepal-airlines-corporation.webp",
    "note": "The Ministry’s 2083 review reports FY 2081/82 accounts while listing FY 2080/81 as the latest final audit. Preliminary FY 2082/83 estimates reported in Aug 2026 indicate ~NPR 23.40B revenue against ~NPR 24.40B expenses (~NPR 1B deficit) pending final compilation. On 24 Dec 2026, OnlineKhabar reported NAC is preparing to lease seven Airbus A320 narrowbody aircraft (five long-term dry leases and two short-term wet leases) - its first planned fleet expansion in eight years, following talks with Airbus on 1 Dec 2026 (https://english.onlinekhabar.com/nepal-airlines-lease-seven-airbus.html)."
  },
  {
    "name": "Nepal Water Supply Corporation",
    "sector": "Water & sanitation",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "https://giwmscdnone.gov.np/media/logo/nwsc%20logo_pnm5xf7.png",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "FY 2081/82 Ministry table; operating income and net loss converted from NPR lakh."
  },
  {
    "name": "Dairy Development Corporation",
    "sector": "Food & agriculture",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "https://www.ddc.gov.np/logo192.png",
    "note": "Latest Ministry operating income and net loss converted from NPR lakh. On 22 Dec 2026, Nepal Police's Central Investigation Bureau (CIB) submitted its investigation report to the Kathmandu District Government Attorney's Office recommending prosecution of 51 individuals (22 arrested) and eight firms for Rs. 246.2M in alleged financial irregularities at DDC (OnlineKhabar: https://english.onlinekhabar.com/cib-submits-report-on-ddc-irregularities-recommends-prosecution-of-51-individuals-and-eight-firms.html)."
  },
  {
    "name": "Udayapur Cement Industries",
    "sector": "Manufacturing",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/udayapur-cement-industries.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Latest Ministry operating income and net loss converted from NPR lakh. The loss exceeded operating income. Production was reported suspended as of 20 Dec 2026 following machinery and input-supply problems. The Ministry of Finance spokesperson confirmed its due-diligence report is complete and under the investment management committee's review; no restart or completed lease was confirmed. Closed refers to production, not legal dissolution (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Hetauda Cement Industry",
    "sector": "Manufacturing",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/hetauda-cement-industry.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Latest Ministry operating income and net loss converted from NPR lakh. The loss exceeded operating income. Production remained suspended as of 1 Dec 2026; its information officer reported a brief March restart followed by another shutdown due to inadequate raw materials and funds (The Rising Nepal: https://www.risingnepaldaily.com/news/89213). The Ministry spokesperson confirmed on 20 Dec that due diligence was complete and the investment management committee is reviewing revival options; no restart or completed lease was confirmed. Closed refers to production, not legal dissolution (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Nepal Metals Company",
    "sector": "Manufacturing",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of PEs FY 2024/25",
    "sourceUrl": "https://mof.gov.np/",
    "note": "Remains closed per the MoF FY 2024/25 review, but administrative expenses continue in the absence of business activity. On 20 Dec 2026 the finance ministry spokesperson confirmed its completed due-diligence report is being considered by the implementation committee for possible investment restructuring; production remains stopped and no operator has been appointed (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Butwal Spinning Mill",
    "sector": "Textiles",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of PEs FY 2024/25",
    "sourceUrl": "https://mof.gov.np/",
    "note": "Remains closed per the MoF FY 2024/25 review; still draws administrative expense despite no operations. On 20 Dec 2026 the finance ministry spokesperson confirmed its completed due-diligence report is being considered by the implementation committee for possible investment restructuring; production remains stopped and no operator has been appointed (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Nepal Orind Magnesite Pvt Ltd",
    "sector": "Mining & minerals",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of PEs FY 2024/25",
    "sourceUrl": "https://mof.gov.np/",
    "note": "Remains closed per the MoF FY 2024/25 review (listed as Orind Magnesite). Administrative expenses continue. On 20 Dec 2026 the finance ministry spokesperson confirmed its completed due-diligence report is being considered by the implementation committee for possible investment restructuring; production remains stopped and no operator has been appointed (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Dhaubadi Iron Company",
    "sector": "Mining & minerals",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of PEs FY 2024/25",
    "sourceUrl": "https://mof.gov.np/",
    "note": "Has not started commercial operations per the MoF FY 2024/25 review - Nepal's first iron mine project, in Nawalparasi. At the Dec 2026 Nepal Infrastructure Summit, China's Hunan Wujing Holdings Group and India's Tridev Global submitted letters of intent for the Dhaubadi iron ore mine and steel plant (Kathmandu Post, 11 Dec 2026) - investor interest at promotion stage only; no change to its pre-operational status is evidenced."
  },
  {
    "name": "Krishi Samagri Company",
    "sector": "Trade & supply",
    "operatingStatus": "Operating",
    "source": "Official company profile / annual report",
    "logo": "https://giwmscdnone.gov.np/media/members/profile_20250314200422_hbeuuos.jpg",
    "sourceUrl": "https://www.kscl.gov.np/pages/introduction/",
    "note": "Government-owned fertilizer importer and distributor. The FY 2081/82 operating income and net result are reported from its official financial report and cross-checked against the Ministry of Finance’s 2083 review."
  },
  {
    "name": "Agricultural Development Bank",
    "sector": "Banking & finance",
    "ownership": "51% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "ADBL Q4 FY 2082/83 interim financial statements (consolidated group)",
    "sourceUrl": "https://adbl.gov.np/storage/reports/2026/09/2631-7418-qfs-fourth-qtr208282-all_1789113313.pdf",
    "logo": "/logos/companies/agricultural-development-bank.webp",
    "note": "The official unaudited fourth-quarter statement for FY 2082/83 gives full-year consolidated group operating income NPR 11.23B and net profit NPR 2.63B; standalone bank figures were NPR 11.22B and NPR 2.63B. These net banking income measures differ from the earlier MoF income summary (FY 2081/82: NPR 23.53B income, NPR 3.63B net result). Government holds 51% of ordinary shares. Q1 FY 2083/84 interim figures are separate. On 23 Dec 2026 (board meeting Poush 7), ADBL proposed a 5% cash dividend (including tax) on ordinary share capital for FY 2082/83 plus 6% annual cash dividend on unredeemable preference share capital, pending NRB and AGM approval (ShareSansar: https://www.sharesansar.com/newsdetail/agricultural-development-bank-proposes-5-cash-dividend-for-the-fy-208283-2026-12-23)."
  },
  {
    "name": "Nepal Bank Limited",
    "sector": "Banking & finance",
    "ownership": "51% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "Nepal Bank 67th AGM notice and audited FY 2082/83 financial summary",
    "sourceUrl": "https://www.nepalbank.com.np/storage/agm-report/1798101352_67th%20AGM%20Notice.pdf",
    "logo": "/logos/companies/nepal-bank-limited.webp",
    "note": "Nepal Bank's 24 Dec 2026 AGM notice gives FY 2082/83 total operating income NPR 12.00B and net profit NPR 3.25B. The comparable FY 2081/82 direct statement gives NPR 12.00B operating income and NPR 3.08B net profit; the older MoF summary had a different reported income basis (NPR 23.65B), not directly comparable. Government ownership remains 51%. The 67th AGM is scheduled for 14 Jan 2027, with book closure 5 Jan 2027; the agenda proposes 2% bonus shares and 4.7% cash dividend (including tax), not yet approved by shareholders. Q1 FY 2083/84 interim figures are separate."
  },
  {
    "name": "Industrial District Management Limited",
    "sector": "Industry & infrastructure",
    "ownership": "99.69% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF 2083 review / IDML",
    "logo": "https://giwmscdnone.gov.np/media/members/profile_20250419170348_txrbpkn.jpg",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Manages Nepal’s government industrial estates. MoF FY 2081/82 operating income and net profit converted from NPR lakh."
  },
  {
    "name": "Herbs Production and Processing Company",
    "sector": "Manufacturing & health",
    "ownership": "99.14% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/herbs-production-and-processing-company.webp",
    "note": "Government-majority medicinal and aromatic plant processor. Latest MoF operating income and net loss for FY 2081/82."
  },
  {
    "name": "Nepal Aushadhi Limited",
    "sector": "Pharmaceuticals",
    "ownership": "99.07% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "State-owned medicines manufacturer. MoF reports FY 2081/82 operating income and net loss; management later reported a turnaround to NPR 30M profit in FY 2082/83 following WHO GMP certification (full revenue statement pending)."
  },
  {
    "name": "Food Management and Trading Company",
    "sector": "Food security & trade",
    "ownership": "98.62% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/food-management-and-trading-company.webp",
    "note": "Public food procurement and distribution enterprise. Latest Ministry operating income and net profit."
  },
  {
    "name": "Nepal Ban Nigam",
    "sector": "Forestry & trade",
    "ownership": "Government majority (public enterprise)",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/nepal-ban-nigam.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "State-controlled timber trading enterprise. Latest operating income and net profit in the Ministry review; the MoF 2083 ownership table reports 96.27% direct government ownership and 3.73% combined other ownership."
  },
  {
    "name": "Nepal Transport and Warehouse Management Company",
    "sector": "Transport & logistics",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/nepal-transport-and-warehouse-management-company.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Government logistics and warehouse operator. FY 2081/82 operating income and net profit from the MoF table."
  },
  {
    "name": "Gorkhapatra Corporation",
    "sector": "Media & publishing",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/gorkhapatra-corporation.webp",
    "note": "State-owned publishing corporation. Operating income and net profit from the latest Ministry table."
  },
  {
    "name": "Janak Education Materials Centre",
    "sector": "Education & publishing",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "https://giwmscdnone.gov.np/media/logo/logo-Picsart-AiImageEnhancer_ryiybgo.png",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Produces school textbooks and learning materials. Latest Ministry operating income and net profit."
  },
  {
    "name": "Nepal Housing Company",
    "sector": "Housing & real estate",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "State-owned housing development entity. FY 2081/82 operating income and net loss from the Ministry review."
  },
  {
    "name": "Janakpur Cigarette Factory",
    "sector": "Manufacturing",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Closed",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/janakpur-cigarette-factory.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Factory is closed. The Ministry review reports a small positive net result, but does not disclose the income line that produced it; do not read this as cigarette-manufacturing profit. On 20 Dec 2026 the finance ministry spokesperson confirmed its completed due-diligence report is being considered by the implementation committee for possible investment restructuring; production remains stopped and no operator has been appointed (https://kathmandupost.com/money/2026/12/20/finance-ministry-moves-to-lease-gorakhkali-rubber-udyog-to-a-private-operator)."
  },
  {
    "name": "Public Service Broadcasting Nepal",
    "sector": "Media & broadcasting",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "logo": "/logos/companies/public-service-broadcasting-nepal.webp",
    "note": "Listed as the public broadcasting institution in the current Ministry review; it consolidates the state broadcasting structure represented by Nepal Television and Radio Nepal."
  },
  {
    "name": "Cultural Corporation",
    "sector": "Culture & performing arts",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/cultural-corporation.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "State cultural institution. FY 2081/82 operating income and net profit from the Ministry review."
  },
  {
    "name": "Nepal Purwadhar Nirman Company",
    "sector": "Infrastructure & construction",
    "ownership": "100% Government of Nepal",
    "operatingStatus": "Operating",
    "source": "MoF Annual Status Review of Public Institutions 2083",
    "logo": "/logos/companies/nepal-purwadhar-nirman-company.webp",
    "sourceUrl": "https://mof.gov.np/content/1739/annual-status-review-of-public-institutions-2083/",
    "note": "Government construction company. FY 2081/82 figures reported by the Ministry of Finance."
  },
  {
    "name": "Employees Provident Fund (Karmachari Sanchaya Kosh)",
    "entityType": "Statutory public fund",
    "sector": "Statutory funds",
    "ownership": "Autonomous statutory public fund; government shareholding percentage is not applicable.",
    "operatingStatus": "Operating",
    "source": "Employees Provident Fund Act, 2019 / official EPF profile",
    "sourceUrl": "https://epf.org.np/np/about-us/",
    "logo": "/logos/companies/employees-provident-fund-karmachari-sanchaya-kosh.webp",
    "note": "Established by the Employees Provident Fund Act, 2019 as an autonomous statutory institution. Its relationship with the Government of Nepal is through the Ministry of Finance. It administers retirement savings for government, public-enterprise and private-sector employees; member contributions are not company revenue or government-owned equity. On 15 Dec 2026, the House Finance Committee directed EPF to submit an action plan within one week covering investment risks and diversification; EPF reported Rs. 754.85B in total loans and investments as of Ashoj-end, with 70.27% in the energy sector (The Rising Nepal: https://risingnepaldaily.com/news/89809)."
  },
  {
    "name": "Health Insurance Board (HIB)",
    "entityType": "Statutory public fund",
    "sector": "Statutory funds",
    "ownership": "Autonomous statutory public board and health-insurance fund; shareholding does not apply.",
    "operatingStatus": "Operating",
    "source": "Health Insurance Act, 2074 / HIB FY 2082/83 fourth-quarter report page",
    "sourceUrl": "https://www.hib.gov.np/content/350/details-of-the-fourth-quarter-report-for/",
    "note": "The Board administers Nepal’s public health-insurance programme under the Health Insurance Act, 2074. Premium contributions and government grants fund the programme; they are not commercial sales or company profit. Track contributions, claims paid, government funding and fund balance instead. Effective 16 Dec 2026 (1 Poush 2083), HIB mandated the National ID card for citizens aged 16+ for enrollment, renewals and service access via the HIB e-Portal, alongside a 60-day strategic purchasing study task force (Nepal News: https://english.nepalnews.com/s/health/national-id-card-mandatory-for-health-insurance-from-december-16/)."
  },
  {
    "name": "Social Security Fund (SSF)",
    "entityType": "Statutory public fund",
    "sector": "Statutory funds",
    "ownership": "Statutory public fund; it has contributors and public oversight, not company shareholders.",
    "operatingStatus": "Operating",
    "source": "Contribution-Based Social Security Act, 2074 / Social Security Fund official reports",
    "sourceUrl": "https://ssf.gov.np/list/annual-reports",
    "note": "The Fund collects employer and worker contributions, invests fund assets and administers health, maternity, accident, disability, old-age, dependent-family and unemployment benefits. Contributions are member funds, not company sales or profit; track contributions, benefits paid, expenses and fund assets instead."
  },
  {
    "name": "Nepal Stock Exchange (NEPSE)",
    "sector": "Financial services",
    "ownership": "Government of Nepal 58.66%; Rastriya Banijya Bank 11.23%; EPF 10%; NRB 9.50%; Prabhu Bank 5%; Laxmi Sunrise Bank 5%; other 0.61% (NEPSE Restructuring Report 2082).",
    "operatingStatus": "Operating",
    "source": "NEPSE Restructuring Report 2082 (financial statements for FY 2081/82)",
    "logo": "/logos/companies/nepal-stock-exchange-nepse.webp",
    "sourceUrl": "https://giwmscdntwo.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A5%8D%E0%A4%B8%E0%A5%87%20%E0%A4%AA%E0%A5%81%E0%A4%A8%E0%A4%B0%E0%A5%8D%E0%A4%B8%E0%A4%82%E0%A4%B0%E0%A4%9A%E0%A4%A8%E0%A4%BE%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%B5%E0%A5%87%E0%A4%A6%E0%A4%A8_2ditykp.pdf",
    "note": "FY 2081/82 total income was NPR 3.40B, total expenses NPR 960M, and net profit after tax NPR 1.80B. The report's total income includes operating and investment income; it is shown in the revenue field as the closest reported equivalent."
  },
  {
    "name": "CDS and Clearing Limited (CDSC)",
    "sector": "Financial services",
    "ownership": "49.07% Government of Nepal; 50.93% Nepal Stock Exchange",
    "operatingStatus": "Operating",
    "source": "CDSC 15th Annual Report FY 2081/82",
    "sourceUrl": "https://cdsc.com.np/downloads_files/2026_02_02_14_59_53_CDSC%2015th%20Annual%20Report%20FY%202081_82.pdf",
    "note": "FY 2081/82 total income was NPR 1.32B and net profit NPR 759.5M. CDSC also collected NPR 18.19B in capital-gains tax, TDS and windfall-gains tax for the Government; that pass-through tax collection is not CDSC company revenue. Mero Share is a CDSC service, not a separate company. On 23 Dec 2026, CDSC proposed a 100% cash dividend from FY 2082/83 profits and called its 16th AGM for 30 Poush 2083 / 14 Jan 2027 (ShareSansar: https://www.sharesansar.com/newsdetail/cdsc-proposes-100-cash-dividend-calls-agm-to-approve-dividend-proposal-2026-12-23)."
  },
  {
    "name": "Securities Board of Nepal (SEBON)",
    "entityType": "Statutory public regulator",
    "sector": "Financial services",
    "ownership": "Autonomous statutory public regulator; not a shareholding company.",
    "operatingStatus": "Operating",
    "source": "SEBON Annual Report FY 2081/82",
    "sourceUrl": "https://www.sebon.gov.np/uploads/2025/12/31/FDIIz6hvv9Y0gsLIhLOiTwwtCroHO550wLKnde7M.pdf",
    "note": "Established by the Government of Nepal to regulate securities markets. Government grants and regulatory fees fund its work; company-style profit and ownership percentages do not apply. On 2 Dec 2026, SEBON submitted two draft bills - the Securities Board of Nepal Bill, 2083 and the Securities Market and Financial Instruments Management Bill, 2083 - to Finance Minister Dr. Swarnim Wagle under the Capital Market Strengthening and Revival Action Plan, 2083 (ShareSansar: https://www.sharesansar.com/newsdetail/sebon-submits-two-new-bills-to-modernize-nepals-capital-market-regulatory-framework-2026-12-02)."
  }
]

export const companies: Company[] = companyRegistry.map((company) => {
  const record = financialRecords[slugify(company.name)]
  if (!record) throw new Error(`Missing financial record for ${company.name}`)
  // A record only lists quarters when they carry a real figure or state.
  const profile = companyProfiles[company.name]
  const shares = profile?.ownershipSlices
  const ownership = shares?.length
    ? shares.map(({ label, percent }) => `${label} ${percent}%`).join('; ')
    : profile?.ownershipContext ?? company.ownership
  return { quarters: [], ...company, ...record, ownership }
})


export const PROJECT_FX_NOTE = 'USD-denominated project figures are shown in रु using the Nepal Rastra Bank buying rate of रु 151.95 per USD on 15 Oct 2026.'
export const PROJECT_FX_SOURCE = 'https://www.nrb.org.np/forex/'

export const projects: Project[] = [
  {
    "name": "Kathmandu-Terai/Madhes Expressway",
    "ministry": "Nepali Army / Ministry of Infrastructure Development",
    "location": "Khokana (Lalitpur) → Nijgadh (Bara)",
    "province": "National",
    "budget": "211.93B (revised DPR)",
    "budgetNote": "The revised Detailed Project Report cost, quoting the Army/progress reporting; planning-stage estimates were far lower - about रु 116B when the Army took over and about रु 85B in early DPR drafts.",
    "progress": 52.01,
    "status": "Delayed",
    "category": "Highway",
    "description": "Nepal’s first expressway - 70.977 km high-speed corridor shaving Kathmandu-Terai travel to about 1 hour. Managed by the Nepali Army since 2017, built in 13 packages, 12 of which are under contract; the Khokana starting-point (package 11) is still unstarted over land and heritage disputes.",
    "updated": "31 Dec 2026",
    "spent": "94.22B",
    "spentNote": "Cumulative expenditure to end-Ason 2083 (Sept 2026) as reported by the Nepali Army; रु 92.68B was the FY-end NPC figure. Previously reported financial progress of 51.47% (Sept 2026) includes mobilization advances and is measured against award values, so it does not equal 94.22/211.93 (44%) - the two figures use different bases.",
    "target": "Chaitra end 2086 / Apr 2030 (3rd extension)",
    "source": "Nepali Army project office briefing to the parliamentary committee, reported by Ratopati and corroborated by The Kathmandu Post",
    "sourceUrl": "https://www.ratopati.com/story/615512/nine-years-have-passed-with-52-percent-of-the-work-done-how-can-we-achieve-fast-track-in-three-years",
    "image": "/images/projects/kathmandu-terai-madhes-expressway-01.webp",
    "gallery": [
      "/images/projects/kathmandu-terai-madhes-expressway-02.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-03.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-04.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-05.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-06.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-07.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-08.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-09.webp",
      "/images/projects/kathmandu-terai-madhes-expressway-10.webp"
    ],
    "galleryCredit": "Hemanta Shrestha / The Kathmandu Post",
    "gallerySourceUrl": "https://kathmandupost.com/visual-stories/2026/01/30/towering-bridges-rise-over-makawanpur-tunnels",
    "management": {
      "agency": "Nepali Army - fast-track directorate",
      "person": "Project chief: Major General Dharmendra Jha (as reported May 2026)",
      "note": "The Cabinet handed construction management to the Army in May 2017 (handover completed August 2017) under the Ministry of Physical Infrastructure and Transport. The Army answers to the Defence Ministry, which relayed the July 2026 third deadline extension approved by the Cabinet. NPC board member Arjun Jung Thapa has separately alleged middlemen influenced early materials procurement - reported, not adjudicated."
    },
    "contractors": [
      {
        "name": "China State Construction Engineering Corporation (CSCEC)",
        "packages": "Package 1 and the Mahadevtar tunnel (रु 21.61B)",
        "origin": "China",
        "website": "https://www.cscec.com",
        "note": "Awarded May 2022. Its Mahadevtar left tube (longest tunnel on the project) broke through on 4 September 2026."
      },
      {
        "name": "Poly Changda Engineering Co. (Desheng JV partner reported as 'Poli Changda')",
        "packages": "Packages 2 and 4",
        "origin": "China",
        "note": "Awarded May 2022 alongside package 1."
      },
      {
        "name": "Kumar-Roshan-Sichuan JV",
        "packages": "Package 3",
        "origin": "Nepal-China joint venture",
        "note": "Where the first blacktopping happened: ~1 km of main carriageway and 7 km of service road paved as of mid-2026."
      },
      {
        "name": "CAMCE-SDLCQ JV (China CAMC Engineering)",
        "packages": "Package 5",
        "origin": "China",
        "website": "http://www.camce.com.cn"
      },
      {
        "name": "China First Highway Engineering Co. (CFHEC)",
        "packages": "Package 6",
        "origin": "China",
        "website": "https://en.cccltd.cn",
        "note": "Contract worth रु 18.8B, signed November 2022. The company's own site (cfhec.com) is offline; the link goes to parent China Communications Construction Co (CCCC), which CFHEC belongs to. The award was contentious: CFHEC had been technically disqualified by the Army, re-entered through a Public Procurement Review Committee order, and lost a bid to India's Afcons Infrastructure (रु 19.99B) by about रु 1.2B before the Supreme Court issued a short-term interim order in December 2022."
      },
      {
        "name": "CRGIC-COVEC JV (China Railway group and China Overseas Engineering Group)",
        "packages": "Package 10",
        "origin": "China",
        "note": "Both partners belong to the China Railway (CREC) group."
      },
      {
        "name": "Sinorung-Ashish-Tundi JV",
        "packages": "Package 7",
        "origin": "Nepal-China joint venture"
      },
      {
        "name": "Longjian-Bhimeshwor JV",
        "packages": "Package 8A",
        "origin": "Nepal-China joint venture"
      },
      {
        "name": "KMC Constructions Limited",
        "packages": "Package 8B",
        "origin": "India",
        "website": "https://kmcgroup.co.in",
        "note": "The only Indian firm on the roster; Hyderabad-based group."
      },
      {
        "name": "Jiangxi-Hanuman-Baniya JV",
        "packages": "Package 9A",
        "origin": "Nepal-China joint venture"
      },
      {
        "name": "XCGGC-Hanuman-Baniya JV (Xinjiang Construction Group)",
        "packages": "Package 9B",
        "origin": "Nepal-China joint venture"
      },
      {
        "name": "Package 11 - no contractor",
        "packages": "Khokana-Bungamati section (includes 4 of the 89 bridges)",
        "origin": "Not tendered",
        "note": "Procurement has not begun: land acquisition (538 ropani outstanding), compensation disputes and Newar cultural-heritage concerns keep the zero-point unresolved; options including an alignment toward Chobhar dry port are under study."
      }
    ],
    "changeLog": [
      {
        "date": "31 Dec 2026",
        "field": "Physical and financial progress / parliamentary oversight",
        "from": "51.39% physical progress (reported 18 Dec 2026)",
        "to": "52.01% physical and 53.30% financial progress as of 30 Dec 2026 (Poush 15)",
        "source": "Nepali Army project office briefing to Parliament, reported by Ratopati and corroborated by The Kathmandu Post",
        "sourceUrl": "https://www.ratopati.com/story/615512/nine-years-have-passed-with-52-percent-of-the-work-done-how-can-we-achieve-fast-track-in-three-years",
        "note": "The project office reported the figures to the parliamentary committee on 31 December; a five-member oversight subcommittee was formed. The committee meeting record is at https://digital.parliament.gov.np/baithak-detail/645a469b-82b3-4223-a6a9-1b4994e6161f (minutes not published in the accessible record). The Kathmandu Post corroborated the rounded progress on 1 January 2027: https://kathmandupost.com/national/2027/01/01/lamsal-threatens-contractors-but-defends-army-over-kathmandu-tarai-expressway-delays. No new comparable cumulative rupee expenditure or revised completion deadline was verified; the April 2030 target is retained."
      },
      {
        "date": "FY 2082/83",
        "field": "Completion forecast",
        "from": "Apr 2027 (second-extension target)",
        "to": "FY 2029/30 (Army internal estimate)",
        "source": "Project update record; revised official target not confirmed",
        "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
        "note": "Preserved Army internal estimate from the earlier record. The original deadline was August 2021; extensions: Oct 2077 BS (to Nov/Dec 2081), Apr 2080 BS (to Apr 2027), and Jul 2026 (to Chaitra end 2086 / Apr 2030)."
      },
      {
        "date": "13 Oct 2026",
        "field": "Progress / completion deadline",
        "from": "48.72% physical (mid-Jul 2026); target FY 2083/84 pending extension",
        "to": "50.02% physical, 51.47% financial (incl. mobilization); deadline extended a third time to Chaitra end 2086 (about April 2030)",
        "source": "Nepali Army, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/09/23/expressway-deadline-extended-for-third-time-as-project-nears-a-decade-with-half-the-work-unfinished",
        "note": "Cabinet approved the third extension in July 2026, citing the unresolved Khokana section and slow tunnelling. About ten years in, spending stands at रु 94.22B of the revised रु 211.93B DPR. Mahadevtar - the longest tunnel (3,486 m left tube, रु 21.61B contract) - broke through on 4 September 2026; Dhedre and Lendanda are pierced in both tubes; contracts cover 85 of 89 bridges (5 completed). Package 11 (Khokana-Bungamati, incl. 4 bridges) still has no contract because the zero-point land and heritage dispute remains; officials are weighing alternate alignments toward Chobhar dry port."
      },
      {
        "date": "18 Dec 2026",
        "field": "Proposed alignment / physical progress",
        "from": "Khokana zero-point under dispute; 50.54% physical progress in the previous local record",
        "to": "Government preparing a proposed shift of the starting point to Chobhar dry port; physical progress reported at 51.39%",
        "source": "The Kathmandu Post, citing the National Planning Commission and Nepali Army",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/18/expressway-starting-point-to-shift-from-khokana-to-chobhar",
        "note": "The Chobhar alignment is under preparation and remains subject to stakeholder discussions. The report says the proposed route would add 1.5 km. It is not a final alignment approval."
      },
      {
        "date": "18 Oct 2026",
        "field": "Expenditure reconciliation / contractor record",
        "from": "NPC FY-end spend रु 92.68B; contractor list not published in the record",
        "to": "Army Ason-end spend रु 94.22B; full 12-package contractor roster added with verified websites where they exist",
        "source": "Nepali Army progress reporting via Ratopati / Hamro Patro; contract history from Kathmandu Post / Annapurna Express",
        "sourceUrl": "https://english.ratopati.com/story/82891/kathmandu-terai-fast-track-only-50-percent-progress-in-a-decade",
        "note": "Reconciling the figures in our own record: the NPC figure (रु 92.68B, FY-end 2025/26) and the Army figure (रु 94.22B, end-Ason 2026) are not contradictions, just two different cut-off dates. The real inconsistency is in the bases: reported financial progress of 51.47% 'including mobilization' implies ~रु 109B, which exceeds the रु 94.22B expenditure figure - progress percentages are computed on award/contract values while the rupee amount is expenditure, so they can never match exactly. On cost, the revised DPR (रु 211.93B) sits far above both the रु 116B estimate at Army takeover (2074 BS) and the ~रु 85B early planning figure. Contractor record: 12 of 13 packages hold signed contracts, Chinese state firms hold every wholly-Chinese package; packages 3, 7, 8A, 9A, 9B are Nepali-Chinese JVs and package 8B is India's KMC Constructions. Package 11 (Khokana) was never tendered. NPC member Arjun Jung Thapa separately alleged that middlemen ('dalals') manipulated materials specifications early in the Army's procurement, which the Army says it is addressing with reward-and-punishment policy; that claim is reported, not adjudicated."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "31 Dec 2026",
        "title": "Army reports physical progress at 52.01%",
        "type": "Update",
        "text": "The Army project office told the parliamentary committee that physical progress was 52.01% and financial progress 53.30% as of 30 December 2026 (Poush 15). A five-member oversight subcommittee was formed. Financial progress is not a new cumulative rupee expenditure figure; the April 2030 deadline remains unchanged."
      },
      {
        "date": "18 Dec 2026",
        "title": "Chobhar starting point proposed; physical progress at 51.39%",
        "type": "Update",
        "text": "The Government is preparing a proposed shift of the expressway starting point from Khokana to Chobhar dry port to address the unresolved dispute. The alignment is not final. Physical progress was reported at 51.39%."
      },
      {
        "date": "18 Nov 2026",
        "title": "Mahadevtar right bore breaks through; progress reaches 50.54%",
        "type": "Milestone",
        "text": "The 3,454 m Mahadevtar tunnel excavation broke through, completing both parallel bores. The Army says 6 of 14 tunnel bores are excavated; 8 remain underway. Khokana-Dukuchhap land acquisition and the uncontracted 6.5 km section remain unresolved."
      },
      {
        "date": "26 Jul 2026",
        "title": "49% physical - 12 of 13 packages started",
        "type": "Update",
        "text": "Progress 48.72% physical / 50.63% financial mid-Jul 2026. Khokana starting-point land dispute unresolved; Army estimates ~3 more years beyond Apr 2027 deadline."
      },
      {
        "date": "14 Jul 2026",
        "title": "Alert - Khokana land compensation pending",
        "type": "Alert",
        "text": "NPC Annual Review flagged Bagmati section land compensation as blocking milestone. No court resolution yet."
      },
      {
        "date": "30 Jan 2026",
        "title": "Towering bridges rise over Makawanpur tunnels",
        "type": "News",
        "text": "Kathmandu Post photo-essay: 6 major bridges launched, 4 tunnels breakthrough completed."
      },
      {
        "date": "Apr 2027",
        "title": "Target at risk - 3-year overrun estimate",
        "type": "Milestone",
        "text": "Original Apr 2027 target flagged “at risk” by Nepali Army. New internal estimate: FY 2029/30."
      }
    ]
  },
  {
    "name": "Budhigandaki Hydropower (1,200 MW)",
    "ministry": "Ministry of Energy, Water Resources & Irrigation",
    "location": "Dhading-Gorkha (Budhigandaki River)",
    "province": "Gandaki",
    "budget": "406B",
    "progress": 16.55,
    "status": "At risk",
    "category": "Hydropower",
    "description": "263 m-high storage dam - the country’s largest reservoir - to generate 3.38 TWh/yr and tame floods near Kathmandu’s load centre.",
    "updated": "26 Dec 2026",
    "spent": "42.8B",
    "target": "FY 2092/93 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/budhigandaki-hydropower-1-200-mw-01.webp",
    "gallery": [
      "/images/projects/budhigandaki-hydropower-1-200-mw-01.webp",
      "/images/projects/budhigandaki-hydropower-1-200-mw-02.webp"
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Camp and bridge enabling works active; main dam and powerhouse not started as of 26 Dec."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "Main construction not yet started; designation under review",
        "type": "Update",
        "text": "NPC infrastructure member confirmed main construction has not started and the National Pride portfolio is under review. November camp, bridge and staff housing are enabling works, not dam or powerhouse construction."
      },
      {
        "date": "11 Dec 2026",
        "title": "Indian startup submits summit LOI for Budhi Gandaki",
        "type": "News",
        "text": "Neuron Energy Network Pvt Ltd of India submitted a letter of intent for the Budhi Gandaki multipurpose project (and the Dudhkoshi reservoir project) at the Nepal Infrastructure Summit. Summit reporting notes the startup's paid-up capital is about Rs 1.773M with turnover of 131,000 Indian rupees in 2023-24 - an LOI only, not an investment commitment, and no change to the January 2028 main-works target."
      },
      {
        "date": "25 Nov 2026",
        "title": "Camp office and bridge construction formally launched",
        "type": "Milestone",
        "text": "Foundations were laid for the project company office, staff housing and a concrete bridge at Siurenitar. The CEO said these are enabling works for staffing the site; main dam and powerhouse construction is still targeted for January 2028."
      },
      {
        "date": "05 Jun 2026",
        "title": "Financing modality approved - 30/70",
        "type": "Milestone",
        "text": "Government approved 30% equity / 70% concessional debt Feb-Mar 2026. Main works tender pre-qual targeted Jan 2028."
      },
      {
        "date": "18 Mar 2026",
        "title": "Land acquisition 96% - रु 45B paid",
        "type": "Update",
        "text": "96% land acquired in Dhading-Gorkha; रु 45B compensation disbursed, resettlement camps under construction."
      },
      {
        "date": "12 Jan 2026",
        "title": "Lot 1 tender - camp & access road",
        "type": "News",
        "text": "Budhigandaki Company floated Lot 1: access road, bridge & camp facilities. Bids due Apr 2026."
      },
      {
        "date": "18 Aug 2024",
        "title": "Alert - funding gap flagged by OAG",
        "type": "Alert",
        "text": "62nd OAG report flagged unsecured debt financing as key risk to 2028 main works start."
      }
    ],
    "changeLog": [
      {
        "date": "25 Nov 2026",
        "field": "Enabling works / main construction schedule",
        "from": "Camp and access works under way; main works targeted for January 2028",
        "to": "Foundations laid for company office, staff housing and concrete bridge at Siurenitar; main dam and powerhouse works remain targeted for January 2028",
        "source": "Budhigandaki Hydropower Company CEO, reported by Radio Nepal",
        "sourceUrl": "https://radionepalonline.com/en/2026/11/25/439275.html",
        "note": "This is a construction-enabling milestone, not the start of the dam or powerhouse. The 16.55% figure remains the NPC cumulative project progress through FY 2082/83."
      },
      {
        "date": "11 Dec 2026",
        "field": "Investment promotion (summit LOI)",
        "from": "No summit investor interest reported",
        "to": "Neuron Energy Network Pvt Ltd (India) submitted a letter of intent for the Budhi Gandaki multipurpose project at the Nepal Infrastructure Summit 2026",
        "source": "Kathmandu Post, Nepal Infrastructure Summit reporting",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/11/domestic-firms-dominate-investment-pledges-at-nepal-infrastructure-summit",
        "note": "Reported alongside a caution from former minister Kulman Ghising that LOIs should not be read as investment commitments. The same report gives Neuron Energy's paid-up capital as about Rs 1.773M and 2023-24 turnover as 131,000 Indian rupees, so investor quality is unverified. No change to progress (16.55% NPC), budget or the January 2028 main dam/powerhouse target."
      },
      {
        "date": "26 Dec 2026",
        "field": "Main construction not yet started; designation under review",
        "from": "Previous evidence retained in project history",
        "to": "NPC infrastructure member confirmed main construction has not started and the National Pride portfolio is under review. November camp, bridge and staff housing are enabling works, not dam or powerhouse construction.",
        "source": "National Planning Commission member, direct Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "No evidence project has been delisted; 16.55% NPC reported cumulative progress retained."
      }
    ]
  },
  {
    "name": "Mid-Hill (Pushpalal) Highway",
    "ministry": "Department of Roads",
    "location": "Chiyobhanjyang (Panchthar) → Jhulaghat (Baitadi)",
    "province": "National",
    "budget": "84.3B",
    "progress": 84.68,
    "status": "At risk",
    "category": "Highway",
    "description": "1,879 km mid-hills lifeline linking 215 settlements in 26 hill districts. Began 2007; cost more than doubled from रु 33.36B as deadlines slipped twice.",
    "updated": "28 Dec 2026",
    "spent": "73.6B",
    "target": "BS 2084/85 (extended)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/mid-hill-pushpalal-highway-01.webp",
    "changeLog": [
      {
        "date": "28 Dec 2026",
        "field": "Fourth procurement round for stalled Bheri bridge",
        "from": "Previously recorded update: 7 Oct 2026",
        "to": "Fourth procurement round for stalled Bheri bridge",
        "source": "Project office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/28/fourth-tender-issued-for-bheri-bridge-stalled-for-14-years",
        "note": "Project office issued a fourth invitation for bids for the bridge connecting Rukum West and Jajarkot after earlier contracting failures. Estimated cost NPR 247 million; bids due 12 Jan 2027. No award yet. Existing published aggregate figures are retained."
      },
      {
        "date": "7 Oct 2026",
        "field": "Major structures / monsoon status",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "Three new motorable bridges over Yamdi Khola (Pokhara) and at Panibihad (Annapurna RM) completed and opened along the Kaski section",
        "source": "Pushpalal Highway Planning Office (Parbat), reported by Khabarhub",
        "sourceUrl": "https://english.khabarhub.com/2026/07/571012/",
        "note": "Two 52 m bridges flank the existing Yamdi Khola crossing in Pokhara-1 and a 124 m bridge went up at Panibihad near Ghattekhola; all built under a single रु 215.978M contract with Geeta Construction (Syangja), clearing long-standing bottlenecks where the widened road narrowed at old bridges. The same monsoon kept the western stretches fragile: night traffic was banned in eastern Rukum after landslides, and floods blocked the Baglung section in September - reported without a single consolidated damage figure, so the NPC total stands unchanged."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "28 Dec 2026",
        "title": "Fourth procurement round for stalled Bheri bridge",
        "type": "Alert",
        "text": "Project office issued a fourth invitation for bids for the bridge connecting Rukum West and Jajarkot after earlier contracting failures. Estimated cost NPR 247 million; bids due 12 Jan 2027. No award yet."
      }
    ]
  },
  {
    "name": "Postal Highway (Hulaki Rajmarg)",
    "ministry": "Department of Roads",
    "location": "Bhadrapur (Jhapa) → Daiji (Kanchanpur)",
    "province": "National",
    "budget": "101.93B",
    "progress": 75.41,
    "status": "At risk",
    "category": "Highway",
    "description": "1,875 km Terai artery with 35 feeder roads to the Indian border, serving 8 million people across 21 Madhesh districts.",
    "updated": "25 Dec 2026",
    "spent": "73.38B",
    "target": "FY 2086/87 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/postal-highway-hulaki-rajmarg-01.webp",
    "updates": [
      {
        "date": "25 Dec 2026",
        "title": "Nepalgunj four-lane upgrade advances",
        "type": "Update",
        "text": "The project office reported that owners cleared 1,061 structures along a 1.92 km section to enable the four-lane upgrade. The NPR 398.4 million contract (including VAT and provisional sums) began in November with a one-year term."
      },
      {
        "date": "27 Nov 2026",
        "title": "Kamala bridge opening pushed to first week of Poush",
        "type": "Update",
        "text": "Hulaki Road Directorate Chief Engineer Krishna Mahato reported the Kamala River bridge missed its early-Mangsir opening target due to unfinished approach earth-filling, deck surfacing, railings and painting, with opening for light vehicles and pedestrians now expected in the first week of Poush (late Dec 2026)."
      },
      {
        "date": "13 Nov 2026",
        "title": "Kamala River bridge reaches final works after 15 years",
        "type": "Milestone",
        "text": "Bridge and repair works are reported complete; expansion joints, approach roads, embankments and railings remained. The ministry's latest public target is to open it by December 2026; no opening confirmation found by 26 Nov."
      }
    ],
    "changeLog": [
      {
        "date": "25 Dec 2026",
        "field": "Nepalgunj four-lane upgrade advances",
        "from": "Previously recorded update: 27 Nov 2026",
        "to": "Nepalgunj four-lane upgrade advances",
        "source": "Postal Highway Project Office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/25/owners-demolish-1-061-structures-for-postal-highway-expansion",
        "note": "The project office reported that owners cleared 1,061 structures along a 1.92 km section to enable the four-lane upgrade. The NPR 398.4 million contract (including VAT and provisional sums) began in November with a one-year term. Existing published aggregate figures are retained."
      },
      {
        "date": "27 Nov 2026",
        "field": "Kamala bridge opening schedule",
        "from": "Early-Mangsir / December 2026 opening target",
        "to": "Missed early-Mangsir target; expected to open to light vehicles and pedestrians in first week of Poush",
        "source": "Hulaki Road Directorate (Janakpurdham) via Thahakhabar / Niguro",
        "sourceUrl": "https://www.niguro.com/news/kamala-river-bridge-dhanusha-siraha",
        "note": "Approach road earth-filling, deck surface layer, railings and painting remained unfinished. Does not change the Postal Highway's 75.41% national cumulative progress."
      },
      {
        "date": "13 Nov 2026",
        "field": "Kamala bridge status (Siraha-Dhanusha section)",
        "from": "Long-delayed bridge still not in service",
        "to": "Bridge work at final stage; opening targeted by December 2026",
        "source": "Postal Highway Directorate, reported by Onlinekhabar",
        "sourceUrl": "https://english.onlinekhabar.com/kamala-river-bridge-almost-done.html",
        "note": "This is a section-level milestone. It does not change the Postal Highway's 75.41% national cumulative progress figure."
      },
      {
        "date": "3 Aug 2026",
        "field": "Section status (Kanchanpur tail)",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "The district's 62-km postal-highway stretch remained incomplete 9.5 years after contracts were signed (Falgun 2073); the Belauri-Beldadi middle package (रु 410M, रु 280M drawn) is back in re-tender",
        "source": "Postal Highway Planning Office (Dhangadhi), reported by Nepal News",
        "sourceUrl": "https://english.nepalnews.com/s/nation/kanchanpur-postal-highway-remains-incomplete-after-9-5-years/",
        "note": "First (Dokebazar-Belauri) and final (Beldadi-Daiji, 24-km) packages are completed - the latter in defects-liability period - but contractor Baba Hans Siddhisai JV paved 11 km of the middle package that had already degraded, prompting termination. About 1,400 m near Pachui cannot be paved while India contests the border strip. A 35-day encroachment-clearance drive on postal-highway corridor land was later ordered in September 2026 (Rising Nepal), without a published damage or completion figure for this large multi-district project."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Madan Bhandari Highway",
    "ministry": "Department of Roads",
    "location": "Damak (Jhapa) → Rupandehi (Inner Terai)",
    "province": "National",
    "budget": "75B",
    "budgetNote": "Approximate Department of Roads estimate from 2022 for the full 1,390 km alignment; not a current audited contract ceiling.",
    "progress": 53,
    "status": "Delayed",
    "category": "Highway",
    "description": "740 km Inner Terai highway stitching Siwalik foothills east-west - strategic road, not NPP, but tracked for coverage.",
    "updated": "25 Dec 2026",
    "spent": "38B",
    "spentNote": "Reported through June 2025 for the 740 km under the DoR project directorate only; partial for the full 1,390 km route.",
    "target": "Not reported",
    "source": "Department of Roads - Madan Bhandari Highway (NH 09)",
    "sourceUrl": "https://dor.gov.np/mabhpd/notice/force/madan-bhandari-highway-nh-09",
    "image": "/images/projects/madan-bhandari-highway-01.webp",
    "changeLog": [
      {
        "date": "25 Dec 2026",
        "field": "Western Surkhet road packages progress unevenly",
        "from": "Previously recorded update: 27 May 2026",
        "to": "Western Surkhet road packages progress unevenly",
        "source": "Project office information officer, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/92149/progress-remains-at-45-percent-despite-4-extensions-for-construction-of-13-kilometer-road",
        "note": "The project office reported paving about 20 km of the 47 km road west of Khambagade and work starting towards Lagam Dhamsain on 8 Dec. Baddichaur–Khambagade remains delayed despite extensions. Existing published aggregate figures are retained."
      },
      {
        "date": "15 Oct 2026 (report dated 15 Sep 2026)",
        "field": "Section status (Baddichaur-Khambagade, Surkhet)",
        "from": "27 May 2026 record: aggregate NPC/DoR position only",
        "to": "The 13.9-km Baddichaur-Khambagade section stands at 50% physical / 40% financial with the extension file (to Jestha 2084) still pending at the ministry",
        "source": "Infrastructure Development Directorate, Surkhet - engineer Bijendrajong Shahi, reported by ekantipur",
        "sourceUrl": "https://ekantipur.com/karnali-pradesh/2026/09/15/construction-of-baddichaur-khambagade-road-on-madan-bhandari-highway-slows-down-44-28.html",
        "note": "Anak-Jaidev JV Banke signed the रु 424.761M contract in Shrawan 2079 for completion by Ashar 24, 2081, but land handover and tree-felling finished only in Shrawan 2082, after the first deadline had lapsed. With the JV partner Jaidev ineffective, main contractor Anak took sole responsibility; extensions to Ashar 2083 plus two further months were granted and the file now requests Jestha 24, 2084. Forest clearance cleared only on Asar 23, 2083; bitumen supply and river-material shortages also slowed works."
      },
      {
        "date": "2022 (DoR page dated 2078-10-13 BS)",
        "field": "Estimated project cost",
        "from": "Unavailable",
        "to": "रु 75B (approx. DoR estimate)",
        "source": "Department of Roads - Madan Bhandari Highway (NH 09)",
        "sourceUrl": "https://dor.gov.np/mabhpd/notice/force/madan-bhandari-highway-nh-09",
        "note": "DoR labels this an approximate estimate. Its page describes a 1,390 km alignment, with about 740 km implemented by the project directorate and the rest by other offices; treat this as a broad historical estimate, not a current audited contract ceiling."
      },
      {
        "date": "Jun 2025",
        "field": "Cumulative expenditure (directorate scope)",
        "from": "Unavailable",
        "to": "रु 38B (partial; 740 km under the DoR project directorate)",
        "source": "Kathmandu Post, citing the Madan Bhandari Highway Project Director",
        "sourceUrl": "https://kathmandupost.com/national/2025/06/13/delays-budget-shortfalls-plague-sindhuli-hetauda-section-of-madan-bhandari-highway",
        "note": "The project director reported total expenditure to date of रु 38 billion for the 740 km under the directorate, not the full 1,390 km route. Historical snapshot; not comparable to the broad रु 75B whole-project estimate for an overspend test."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "25 Dec 2026",
        "title": "Western Surkhet road packages progress unevenly",
        "type": "Alert",
        "text": "The project office reported paving about 20 km of the 47 km road west of Khambagade and work starting towards Lagam Dhamsain on 8 Dec. Baddichaur–Khambagade remains delayed despite extensions."
      }
    ]
  },
  {
    "name": "North-South Koshi Corridor",
    "ministry": "Department of Roads",
    "location": "Chatara (Sunsari) → Kimathanka (Sankhuwasabha, Tibet border)",
    "province": "Koshi",
    "budget": "16.2B",
    "progress": 49,
    "status": "Delayed",
    "category": "Highway",
    "description": "375 km Koshi gorge road opening Nepal-Tibet trade via Kimathanka. 4 km track still unopened; sharp bends flagged for redesign.",
    "updated": "22 Dec 2026",
    "spent": "7.28B",
    "target": "FY 2085/86 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "changeLog": [
      {
        "date": "22 Dec 2026",
        "field": "Kimathanka border infrastructure remains unfinished",
        "from": "Previously recorded update: 4 Dec 2026",
        "to": "Kimathanka border infrastructure remains unfinished",
        "source": "Nepal consul general, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/22/china-explores-new-border-crossings-amid-disruptions-at-three-existing-points",
        "note": "Nepal's consul general in Lhasa described existing Chinese facilities at Chentang and land allocated for Nepali customs infrastructure at Kimathanka. Facilities on the Nepal side and the Arun crossing remain outstanding; no new crossing opening was confirmed. Existing published aggregate figures are retained."
      }
    ],
    "updates": [
      {
        "date": "22 Dec 2026",
        "title": "Kimathanka border infrastructure remains unfinished",
        "type": "Update",
        "text": "Nepal's consul general in Lhasa described existing Chinese facilities at Chentang and land allocated for Nepali customs infrastructure at Kimathanka. Facilities on the Nepal side and the Arun crossing remain outstanding; no new crossing opening was confirmed."
      }
    ]
  },
  {
    "name": "North-South Kaligandaki Corridor",
    "ministry": "Department of Roads",
    "location": "Sunauli (Nawalparasi) → Korala (Mustang, Tibet border)",
    "province": "Gandaki",
    "budget": "35B",
    "progress": 71.23,
    "status": "At risk",
    "category": "Highway",
    "description": "442 km Sunauli-Korala corridor through Kaligandaki gorge to Mustang’s Tibetan frontier. The Gaindakot-Ramdi-Maldhunga stretch hit 78.5%; monsoon repeatedly wrecks the lower reaches.",
    "updated": "13 Dec 2026",
    "spent": "23.5B",
    "target": "FY 2088/89 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "changeLog": [
      {
        "date": "13 Dec 2026",
        "field": "Tender issued for remaining Ghasa–Jomsom works",
        "from": "Previously recorded update: 15 Oct 2026",
        "to": "Tender issued for remaining Ghasa–Jomsom works",
        "source": "Department of Roads, signed bid invitation",
        "sourceUrl": "https://www.dor.gov.np/kcrp-bjk/notice/force/invitation-for-bids-no-ifb01-083-84#page=1",
        "note": "The Department of Roads issued IFB01/083/84 for remaining works between chainages 20+00 and 38+500. Bids close on 4 Jan 2027; contract award and construction completion are not yet established. Existing published aggregate figures are retained."
      },
      {
        "date": "15 Oct 2026",
        "field": "Monsoon damage / gap list",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "Late-September rains damaged the corridor: रु 65.1M for permanent repair (रु 6.55M immediate repairs) and six-washaway-or-unbuilt bridges needing ~रु 720M",
        "source": "Gaindakot-Ramdi-Maldhunga project office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/10/15/late-september-rains-cause-rs65-1-million-damage-to-kaligandaki-corridor",
        "note": "Project chief at the Palpa office (Shivalal Dahal) tallied landslides, road subsidence, retaining-wall collapses and debris on the lower corridor; the Ramdi-Ranimahal stretch of Bagnaskali-Gulmi villages was the worst hit, with the road partly running in tender anyway and nine gaps left where rivers took out existing work. Through October the Gulmi section reopened after a slide blocked it on Oct 10, and the Beni-Jomsom upper stretch faced fuel shortages for maintenance."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "13 Dec 2026",
        "title": "Tender issued for remaining Ghasa–Jomsom works",
        "type": "Update",
        "text": "The Department of Roads issued IFB01/083/84 for remaining works between chainages 20+00 and 38+500. Bids close on 4 Jan 2027; contract award and construction completion are not yet established."
      }
    ]
  },
  {
    "name": "North-South Karnali Corridor",
    "ministry": "Department of Roads / Nepali Army",
    "location": "Jamunaha (Banke, India) → Hilsa (Humla, Tibet border)",
    "province": "Karnali",
    "budget": "29B",
    "progress": 13,
    "status": "Delayed",
    "category": "Highway",
    "description": "508 km trans-Himalayan lifeline - the slowest NPP. Humla only linked by a Bailey bridge in 2024 after 15 years of cliff-blasting.",
    "updated": "17 Dec 2026",
    "spent": "3.37B",
    "target": "FY 2089/90 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/north-south-karnali-corridor-01.webp",
    "gallery": [
      "/images/projects/north-south-karnali-corridor-01.webp"
    ],
    "changeLog": [
      {
        "date": "17 Dec 2026",
        "field": "Five road-upgrade packages now contracted",
        "from": "Previously recorded update: 19 Nov 2026",
        "to": "Five road-upgrade packages now contracted",
        "source": "Karnali Corridor project chief, reported by The Rising Nepal",
        "sourceUrl": "https://epaper.gorkhapatraonline.com/pdf/5029?file=%2Fuploads%2Ffile%2F2026%2F12%2Frisingnepal%2F2026-12-17-12-08-53-TRN-17Dec-02.pdf",
        "note": "The project chief reported contracts for 73 km of blacktop and 7 km of gravel upgrades, with three years allowed for delivery; six proposed bridge works were at the agreement stage. These are package milestones, not whole-corridor completion. Existing published aggregate figures are retained."
      },
      {
        "date": "19 Nov 2026",
        "field": "Paving procurement / corridor contracts",
        "from": "50 km under southern blacktopping contracts; NPC 13% aggregate only",
        "to": "Five new blacktopping packages covering 80 km (रु 4.03B total) selected/awarded across southern and northern sections, bringing total contracted paving to 130 km",
        "source": "Karnali Corridor Project / Ministry of Infrastructure Development, reported by Meroauto",
        "sourceUrl": "https://www.en.meroauto.com/karnali-corridor-paving-expands-contract-awarded-for-additional-80-km/",
        "note": "Southern section (41 km, three packages under a >रु 3B multi-year programme): 13 km Khulalu–Kot (Yeti Builders, रु 753.13M excl. VAT), 15 km Bhukka Khola–Piluchaur (Lama-Sunkoshi JV, रु 704.66M), 13 km Tumcha–Salisalla (Pacific Engineering, रु 724.72M). Northern section (39 km, two packages): 18.2 km Kharpunath–Kharikhet (Divyajyoti Construction, रु 856.21M incl. VAT) and 20.8 km Kharikhet–Salisalla (SKCPL/BNT/Bagmati JV, रु 1.00B). Joins 50 km already underway (23.7 km Piluchaur–Kuwadi and 27.3 km Kuwadi–Tumcha) with a three-year completion target; proposed ~95 km Chinese-assisted Simikot–Hilsa two-lane expansion remains uncertain. NPC's 13% cumulative progress stands until a newer official cumulative figure is published."
      }
    ],
    "updates": [
      {
        "date": "17 Dec 2026",
        "title": "Five road-upgrade packages now contracted",
        "type": "Milestone",
        "text": "The project chief reported contracts for 73 km of blacktop and 7 km of gravel upgrades, with three years allowed for delivery; six proposed bridge works were at the agreement stage. These are package milestones, not whole-corridor completion."
      },
      {
        "date": "19 Nov 2026",
        "title": "Five blacktopping packages worth रु 4.03B advance for 80 km",
        "type": "Milestone",
        "text": "Contractors were selected/awarded across five packages (41 km southern Khulalu–Salisalla and 39 km northern Kharpunath–Salisalla) worth रु 4.03B on a three-year target, lifting total corridor length under blacktopping contracts to 130 km. Overall NPC cumulative progress remains 13%."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Nijgadh International Airport",
    "ministry": "Ministry of Culture, Tourism & Civil Aviation",
    "location": "Nijgadh, Bara (Madhesh)",
    "province": "Madhesh",
    "budget": "165B (NPC estimate)",
    "progress": 0,
    "status": "Delayed",
    "category": "Airport",
    "description": "Planned 4-runway mega-hub to relieve Tribhuvan Airport, frozen after the Supreme Court flagged its EIA inside old-growth forest.",
    "updated": "26 Dec 2026",
    "spent": "610M (partial, through FY 2077/78)",
    "target": "Stalled - SC ruling",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/nijgadh-international-airport-01.webp",
    "changeLog": [
      {
        "date": "26 Dec 2026",
        "field": "National-pride classification under review",
        "from": "Previously recorded update: 10 Dec 2026",
        "to": "National-pride classification under review",
        "source": "National Planning Commission member Arjun Jung Thapa, Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "An NPC member described the airport among projects being reconsidered in a review of the national-pride portfolio. Construction has not started; the interview is not a final delisting decision. Existing published aggregate figures are retained."
      },
      {
        "date": "FY 2077/78 (2020/21)",
        "field": "Cumulative expenditure",
        "from": "Unavailable",
        "to": "रु 610M (partial, through FY 2077/78)",
        "source": "Office of the Auditor General, 58th Annual Report",
        "sourceUrl": "https://oag.gov.np/site_uploads/bg1-Some%20sections%20of%20Annual%20Report%202078%20English%20Version..pdf",
        "note": "The national pride projects table reports NPR 0.61 billion total expenditure to date. This is a historical audited snapshot, not a current cumulative total. It is below the report's NPR 165 billion estimated cost; this snapshot does not establish current budget status."
      },
      {
        "date": "29 May 2026",
        "field": "Policy status",
        "from": "Frozen since the May 2022 Supreme Court verdict",
        "to": "FY 2083/84 budget pledges a construction-modality decision within six months; site work remains untouched",
        "source": "Finance Minister Swarnim Wagle's budget speech, reported by Republica",
        "sourceUrl": "https://www.myrepublica.nagariknetwork.com/index.php/news/second-intl-airport-construction-model-to-be-finalized-within-6-months-51-11.html",
        "note": "The court-mandated reassessment file has sat between the tourism ministry and CAAN for four years; an earlier committee report (Apr 2024) recommended the BOOT model. About रु 1B has been spent to date with land acquisition, settlement relocation of Tangiya (1,476 households) and river-control works stalled since 2022. Similar promises in FY 2082/83 went nowhere after the government collapse, so this remains a budget-speech commitment, not physical progress; NPC's 0% completion stands."
      },
      {
        "date": "4 Dec 2026",
        "field": "Investment pitch / PPP modality",
        "from": "FY 2083/84 budget pledge to finalize modality within six months",
        "to": "Pitched at $1.07B (~रु 163B) under a PPP model among 23 Project Bank schemes for the 9–10 Dec 2026 Nepal Infrastructure Summit; physical progress remains 0%",
        "source": "Tourism Info Nepal / OnlineKhabar / Ratopati",
        "sourceUrl": "https://tourisminfonepal.com/nijgadh-airport-1-07-billion-ppp-investment/",
        "note": "Ahead of the sixth Nepal Infrastructure Summit (9–10 Dec 2026, showcasing 23 strategic projects worth रु 24.46T), officials moved to present Nijgadh as a 15-million-passenger-capacity PPP investment. Financial structure, land boundaries, environmental requirements and settlement relocation remain unresolved before procurement can begin."
      },
      {
        "date": "10 Dec 2026",
        "field": "Investor expressions of interest (Phase 1)",
        "from": "Pitched as $1.07B PPP among 23 summit schemes; no investor proposals reported",
        "to": "Five groups submitted EOIs for Phase 1 at the summit: Matrix Investment Ventures, ICTC Group, Nepal Development PLC, Turkey-based BA Consulting and Kishor Jung International Trade; Phase 1 construction cost estimated at रु 162B in summit reporting",
        "source": "Kathmandu Post, Nepal Infrastructure Summit reporting",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/10/five-groups-show-interest-in-nijgadh-airport-three-in-upper-arun-hydropower-project",
        "note": "Matrix Investment Ventures proposed $3.2B under a 40-year concession, with proposed Japanese and Dubai-based equity groups, Japan's Resona Bank leading senior debt syndication, Dubai-based Procurely Group for procurement/logistics and Lufthansa Consulting for technical/master-planning support. This is an investor proposal, not the government cost estimate (NPC रु 165B budget field unchanged) and not an investment commitment; CAAN owns the proposed airport and land, environmental and relocation issues remain unresolved. Physical progress remains 0%."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "National-pride classification under review",
        "type": "News",
        "text": "An NPC member described the airport among projects being reconsidered in a review of the national-pride portfolio. Construction has not started; the interview is not a final delisting decision."
      },
      {
        "date": "10 Dec 2026",
        "title": "Five groups submit Phase 1 EOIs at Infrastructure Summit",
        "type": "Update",
        "text": "Matrix Investment Ventures (proposing $3.2B under a 40-year concession), ICTC Group, Nepal Development PLC, Turkey's BA Consulting and Kishor Jung International Trade submitted EOIs for Nijgadh Phase 1, whose construction cost is estimated at रु 162B. EOI-stage only: land, environment and relocation remain unresolved and physical progress stays at 0%."
      },
      {
        "date": "4 Dec 2026",
        "title": "Packaged as $1.07B PPP pitch for Nepal Infrastructure Summit",
        "type": "Update",
        "text": "The government prepared to showcase Nijgadh ($1.07B / ~रु 163B PPP model) among 23 Project Bank infrastructure schemes at the 9–10 December 2026 Nepal Infrastructure Summit. Land boundaries, environmental clearances and settlement relocation remain unresolved, and physical progress stays at 0%."
      },
      {
        "date": "05 Apr 2026",
        "title": "Stalled - Supreme Court EIA ruling",
        "type": "Alert",
        "text": "SC halted clearing inside old-growth forest; no new EIA approved. Annual symbolic budget रु 1B with no physical works."
      },
      {
        "date": "18 May 2022",
        "title": "EIA struck down",
        "type": "News",
        "text": "Supreme Court questioned EIA adequacy; project frozen pending alternative site / full EIA."
      },
      {
        "date": "26 Jul 2020",
        "title": "Milestone - Detailed Master Plan completed",
        "type": "Milestone",
        "text": "4-runway master plan approved, 4.5M pax/yr phase-1."
      }
    ]
  },
  {
    "name": "West Seti Reservoir Hydropower (800 MW)",
    "ministry": "Investment Board Nepal",
    "location": "Doti-Dadeldhura, Sudurpashchim",
    "province": "Sudurpashchim",
    "budget": "200.57B",
    "budgetNote": "Indicative IBN estimate converted from USD; this is a project estimate, not a confirmed appropriation.",
    "progress": 0,
    "status": "Delayed",
    "category": "Hydropower",
    "description": "An 800 MW reservoir project under study by Investment Board Nepal, alongside the 450 MW Seti River-6 project. IBN says the survey-license period was extended in November 2025; construction has not started.",
    "updated": "26 Dec 2026",
    "spent": "340M",
    "spentNote": "IBN reported investment realized through December 2023 for West Seti and SR-6 combined; not a West Seti-only total.",
    "target": "Survey phase; no construction completion date reported",
    "source": "Investment Board Nepal - Dispatch, Feb 2026",
    "sourceUrl": "https://giwmscdntwo.gov.np/media/pdf_upload/IBN%20Dispatch%20February%202026%20%2823%29-Final-%202082-9-27_i6xphmr.pdf",
    "image": "/images/projects/west-seti-reservoir-hydropower-800-mw-01.webp",
    "changeLog": [
      {
        "date": "5 Nov 2026",
        "field": "Development status / environmental review",
        "from": "No construction; NHPC survey and approvals ongoing",
        "to": "NHPC reported its EIA filed with IBN on 7 Sep 2026; as of 5 Nov, IBN had made no further decision on the project since forming a PDA negotiation committee in Sep 2025",
        "source": "NHPC status presentation; Investment Board status reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/11/05/india-secures-4-700mw-in-nepal-but-little-progress-on-projects",
        "note": "NHPC's company presentation records the EIA submission and remaining clearances; construction has not started. Its November presentation: https://www.nhpcindia.com/assests/pzi_public/gallery/17938026250hi.pdf"
      },
      {
        "date": "19 Aug 2026",
        "field": "Development status",
        "from": "IBN Feb 2026: survey licence extended in Nov 2025; construction not started",
        "to": "Still no construction after 44 years of studies; NHPC's survey licence runs out in October 2026 with an IBN PDA drafting committee in place since August 2025",
        "source": "Investment Board Nepal / HoR member Tara Joshi, reported by myRepublica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/news/west-seti-project-stuck-in-studies-for-four-decades-24-93.html",
        "note": "India's NHPC Limited holds the exploration licence (granted 21 Aug 2022) and has received technical clearance; IBN's board approved a Project Development Agreement drafting team led by its CEO on 22 Aug 2025, and the current survey licence is valid until October 2026 - so a decision point falls in late 2026. History repeats: SMEC renewed its licence ten times without building, its agreement ended in 2011, China Three Gorges signed on 29 Feb 2012 targeting construction from Aug 2014 and completion by Jan 2020, and that agreement was terminated in 2018. IBN's Dispatch figures (Feb 2026) remain the latest investment-realization trail."
      },
      {
        "date": "Dec 2023",
        "field": "Investment realized (joint project scope)",
        "from": "Unavailable",
        "to": "रु 340M (West Seti + SR-6 combined; partial)",
        "source": "Investment Board Nepal, Dispatch Nov-Dec 2023",
        "sourceUrl": "https://ibn.gov.np/uploads/documents/ibn-dispatch-vol-64pdf-9235-529-1704446910.pdf",
        "note": "IBN reports रु 0.34 billion investment realized for the combined West Seti and SR-6 projects. This is not West Seti-only expenditure, and no newer cumulative realization amount was located."
      },
      {
        "date": "26 Dec 2026",
        "field": "Main construction remains unstarted",
        "from": "Previous evidence retained in project history",
        "to": "NPC infrastructure member confirmed West Seti construction has not started; portfolio designation is under review, not a confirmed delisting.",
        "source": "National Planning Commission member, direct Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "No newer survey licence extension or West Seti-only realization figure verified."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "Main construction remains unstarted",
        "type": "Update",
        "text": "NPC infrastructure member confirmed West Seti construction has not started; portfolio designation is under review, not a confirmed delisting."
      }
    ]
  },
  {
    "name": "East-West Railway (Mechi-Mahakali)",
    "ministry": "Nepal Railway Board / Ministry of Infrastructure Development",
    "location": "Kakarbhitta (Jhapa) → Gaddachauki (Kanchanpur)",
    "province": "National",
    "budget": "1,017B (NPC estimate)",
    "progress": 3.6,
    "status": "Delayed",
    "category": "Rail",
    "description": "Approximately 925 km planned electrified rail alignment plus Kathmandu spur; the earlier programme description cited 945 km. Land compensation and financing constraints continue.",
    "updated": "24 Dec 2026",
    "spent": "33.73B",
    "target": "Completion year not set",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "changeLog": [
      {
        "date": "24 Dec 2026",
        "field": "Implementing institution",
        "from": "ministry: Department of Railway / Ministry of Infrastructure Development",
        "to": "ministry: Nepal Railway Board / Ministry of Infrastructure Development",
        "source": "Ministry joint secretary, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/24/railway-board-to-take-over-functions-of-dissolved-department",
        "note": "Following the 22 Dec Cabinet decision, the board is taking responsibility for the former departmental functions and resources. A ministry joint secretary is overseeing the transition; the latest report describes the approximately 925 km planned alignment and works across 69 km from Bardibas towards Nijgadh."
      },
      {
        "date": "30 Nov 2026",
        "field": "Implementing institution / OAG status",
        "from": "Department of Railways oversight; FY 2082/83 aggregate only",
        "to": "Cabinet decided to transfer all inventories, assets, liabilities and documents of the abolished Department of Railways to the Nepal Railway Board; OAG reported 3.58% progress (68 km track bed, 16 bridges)",
        "source": "Council of Ministers / OAG report via OnlineKhabar and The Rising Nepal",
        "sourceUrl": "https://english.onlinekhabar.com/govt-decides-to-transfer-rail-departments-assets-liabilities-and-documents-to-railway-board.html",
        "note": "Following the FY 2083/84 budget policy to abolish the Department of Railways, delays in transferring authority had stalled project administration. On 30 Nov 2026 the Cabinet formally approved moving all assets, liabilities and project files to the Nepal Railway Board. Separately, The Rising Nepal (22 Nov 2026) cited the OAG's June 2026 report noting 3.58% progress by mid-July 2025 (68 km track bed and 16 bridges built) and no clearly defined investment model; NPC's 3.6% tracked headline stands."
      }
    ],
    "updates": [
      {
        "date": "24 Dec 2026",
        "title": "Railway Board takes over dissolved department",
        "type": "Milestone",
        "text": "Following the 22 Dec Cabinet decision, the board is taking responsibility for the former departmental functions and resources. A ministry joint secretary is overseeing the transition; the latest report describes the approximately 925 km planned alignment and works across 69 km from Bardibas towards Nijgadh."
      },
      {
        "date": "30 Nov 2026",
        "title": "Cabinet transfers Rail Department assets and projects to Railway Board",
        "type": "Update",
        "text": "The Council of Ministers moved to resolve institutional limbo by transferring all assets, liabilities and project documents from the abolished Department of Railways to the Nepal Railway Board. Physical progress remains stuck around 3.6%."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Nagdhunga-Naubise Tunnel",
    "ministry": "Department of Roads",
    "location": "Nagdhunga Pass, Kathmandu-Dhading",
    "province": "Bagmati",
    "budget": "29B",
    "budgetNote": "Approximate completed project cost reported in August 2026; project cost reports vary by scope.",
    "progress": 100,
    "status": "Completed",
    "category": "Highway",
    "description": "2.7 km twin-tube road tunnel under Nagdhunga pass - Nepal's first modern road tunnel, opened in July 2026 to end the Kathmandu entry bottleneck.",
    "updated": "20 Nov 2026",
    "spent": "26.9B",
    "spentNote": "Approximate May 2026 figure derived from the project director's report that 96% of about रु 28B had been spent; not a final audited total.",
    "target": "FY 2026/27",
    "source": "Nagdhunga Tunnel Construction Project, reported by Clickmandu / Nepal Press",
    "sourceUrl": "https://english.clickmandu.com/2026/11/12214/",
    "image": "/images/projects/nagdhunga-naubise-tunnel-01.webp",
    "changeLog": [
      {
        "date": "20 Nov 2026",
        "field": "First fortnight of toll operations recorded",
        "from": "Previously recorded update: 2 Nov 2026",
        "to": "First fortnight of toll operations recorded",
        "source": "Tunnel project office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/11/20/nagdhunga-tunnelway-collects-rs16-4-million-in-tolls-in-first-15-days",
        "note": "The project office reported 119,029 vehicle passages and about NPR 16.447 million in toll receipts from 1–15 Nov. This is operating revenue, not cumulative project expenditure. Existing published aggregate figures are retained."
      },
      {
        "date": "May 2026 (reported); completed-cost update Aug 2026",
        "field": "Cumulative expenditure (approximate, derived)",
        "from": "Unavailable",
        "to": "रु 26.9B approx. (96% of approx. रु 28B public investment)",
        "source": "Nagdhunga Tunnel Project Director, reported by Khabarhub; completion cost reported by Kathmandu Post",
        "sourceUrl": "https://english.khabarhub.com/2026/06/547379/",
        "note": "The project director said about 96% of the budget had been spent and described the public investment as around रु 28B; रु 26.9B is a calculation from those rounded figures, not an audited exact total. Kathmandu Post later reported the completed project cost at around रु 29B. Treat this as a partial historical estimate, not final expenditure."
      },
      {
        "date": "Jul-Sep 2026",
        "field": "Progress / operating status",
        "from": "68% physical, in construction",
        "to": "Operational - inaugurated 27 Jul 2026; phased trial traffic started 24 Aug 2026",
        "source": "Department of Roads / Nagdhunga Tunnel Road Safety Unit, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/08/24/nagdhunga-road-tunnel-opens-to-private-vehicles",
        "note": "Functional testing was completed ahead of the mid-July (Shrawan) opening, and the tunnel was inaugurated on 27 July 2026. A phased trial operation began 24 August 2026: private vehicles with up to nine passengers may use it 9am-6pm toll-free during trials, with hours and vehicle categories to widen gradually (planned tolls रु 60-65 for cars once regular operation starts). The Gurjudhara flyover came into operation the same day."
      },
      {
        "date": "2 Nov 2026",
        "field": "Commercial tolling / traffic volume",
        "from": "Toll-free phased trial operations",
        "to": "Full commercial tolling launched 1 Nov 2026; ~7,500 vehicles and ~रु 1.17M collected on day one",
        "source": "Nagdhunga Tunnel Construction Project, reported by Clickmandu & Nepal Press",
        "sourceUrl": "https://english.clickmandu.com/2026/11/12214/",
        "note": "Tolling began at midnight on 1 Nov 2026 under Yuxin-ART JV's 5-year रु 1.104B O&M contract (light vehicles रु 65 inbound / रु 60 outbound; minibuses रु 115 / रु 80; buses/medium-large trucks रु 260 / रु 200; heavy multi-axle up to रु 600 / रु 250). Day-one flow (~7,500 vehicles) beat the 5,000/day forecast, with annual toll revenue projected at रु 350M–400M."
      }
    ],
    "updates": [
      {
        "date": "20 Nov 2026",
        "title": "First fortnight of toll operations recorded",
        "type": "Update",
        "text": "The project office reported 119,029 vehicle passages and about NPR 16.447 million in toll receipts from 1–15 Nov. This is operating revenue, not cumulative project expenditure."
      },
      {
        "date": "2 Nov 2026",
        "title": "Commercial tolling starts 1 Nov; ~7,500 vehicles use tunnel on day one",
        "type": "Milestone",
        "text": "Toll collection officially commenced on 1 Nov 2026 under Yuxin-ART JV's रु 1.104B O&M contract, generating ~रु 1.17M from ~7,500 vehicles on opening day (exceeding the 5,000/day forecast)."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Done",
        "date": "27 Jul 2026",
        "note": "Construction completed and the tunnel inaugurated on 27 July 2026."
      },
      {
        "label": "Testing & commissioning",
        "state": "Done",
        "date": "Jul 2026",
        "note": "Functional testing of operational and maintenance vehicles completed ahead of the Shrawan (mid-July) opening."
      },
      {
        "label": "Handover & operations",
        "state": "Done",
        "date": "27 Jul 2026",
        "note": "Inaugurated 27 July 2026; phased trial traffic from 24 August 2026. Yusin-ART JV holds the five-year operate-and-maintain and toll contract."
      }
    ]
  },
  {
    "name": "MCC Nepal Compact - Electricity Transmission Project",
    "ministry": "Millennium Challenge Account Nepal / Ministry of Finance",
    "location": "National transmission network (cross-border connections)",
    "province": "National",
    "budget": "113.51B (NPC estimate, FX converted)",
    "progress": 18.24,
    "status": "Delayed",
    "category": "Power",
    "description": "Compact-funded transmission lines and substations intended to strengthen Nepal’s electricity grid and cross-border power trade. NPC reports cumulative financial progress of 18.24% through FY 2082/83; MCA-Nepal's own figure was 20.56% (over रु 23B spent) by September 2026, with the first 18 km of the cross-border line complete.",
    "updated": "10 Dec 2026",
    "spent": "2.77B (NPC report units, FX converted)",
    "target": "30 Aug 2029 (one-year no-cost extension)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/mcc-nepal-compact-electricity-transmission-project-01.webp",
    "changeLog": [
      {
        "date": "16 Oct 2026",
        "field": "Deadline / programme progress",
        "from": "FY 2085/86 (NPC estimate); 18.24% financial progress only",
        "to": "US agreed up to a 12-month no-cost extension (Cabinet approval pending; MCC board could take it up in December); 18-km New Butwal-India border section complete as of mid-September; MCA-Nepal dashboard: 20.56% overall, transmission works 18.51%, over रु 23B spent",
        "source": "MCA-Nepal / Ministry of Finance, reported by OnlineKhabar, Nepal Standard, BBC Nepali and Madani Beat",
        "sourceUrl": "https://english.onlinekhabar.com/nepal-us-extend-mcc-compact.html",
        "note": "Compact entered into force 30 Aug 2023 with an Aug 2028 completion deadline; total programme value now $747M ($550M US grant after a later +$50M approval, $197M Nepal). The first tender for the 315-km 400-kV line was cancelled (lowest bid ~60% over estimate), restarting the process. MCA-Nepal completed the 18-km New Butwal-India border section in about nine months (53 towers, ~रु 1.24B compensation paid) but energisation still awaits approvals. Remaining packages under contract: 198 km Ratmate-New Damauli-New Butwal plus substations, and the final 117 km Lapsiphedi-Ratmate-New Hetauda awarded to the Ashish-Bozlar JV for ~$76.65M over 42 months - hence the extension request (Trump-era US aid pause January-July 2025 and Trishuli floods also set work back). NPC's rupee expenditure figure and MCA-Nepal's progress percentages use different bases; both are shown rather than merged."
      },
      {
        "date": "29 Nov 2026",
        "field": "Cabinet approval for 1-year extension request",
        "from": "Cabinet approval pending (16 Oct 2026)",
        "to": "Cabinet authorized Ministry of Finance to formally request a one-year, no-cost compact extension (Aug 2028 → Aug 2029) ahead of the 8 Dec 2026 MCC Board meeting",
        "source": "New Business Age / Ratopati",
        "sourceUrl": "https://www.newbusinessage.com/news/50843/nepal-seeks-one-year-extension-of-mcc-compact/",
        "note": "Nepal will not increase its $197M contribution and the $747M total compact budget stays unchanged. MCA-Nepal estimated ~14 months of external delays from the 2025 US operations pause, 2023 procurement restart and natural disasters."
      },
      {
        "date": "8 Dec 2026",
        "field": "Compact deadline formalisation",
        "from": "Aug 2028 (Cabinet authorized extension request on 29 Nov 2026)",
        "to": "Extended by one year to August 2029 at no additional cost after MCC Washington countersigned on 7 Dec 2026",
        "source": "MCC signed Second Amendment (primary legal text); Kathmandu Post / OnlineKhabar",
        "sourceUrl": "https://assets.mcc.gov/content/uploads/second-amendment-nepal-compact.pdf",
        "note": "Finance Minister Dr. Swarnim Wagle signed the amendment on 25 Nov 2026 and MCC headquarters in Washington countersigned on 7 Dec 2026 ahead of the 8 Dec MCC Board meeting chaired by US Secretary of State Marco Rubio (https://english.onlinekhabar.com/mcc-compact-one-year-extension.html). Total $747M budget ($550M US grant, $197M Nepal) remains unchanged. The signed Second Amendment, published by MCC on 23 Dec 2026 (https://www.mcc.gov/resources/doc/second-amendment-nepal-compact/), confirms the six-year compact term and the 7 Dec 2026 last signature; it corroborates the existing 30 Aug 2029 target. Original reporting: https://kathmandupost.com/national/2026/12/08/nepal-us-formalise-extension-of-mcc-projects-by-a-year."
      },
      {
        "date": "10 Dec 2026",
        "field": "Distribution code consultancy offers opened",
        "from": "Previous evidence retained in project history",
        "to": "MCA-Nepal recorded five offers opened for ERC distribution and supply code consultancy under ETP reference MCA-N/ETP/QCBS/023. Procurement opening is not an award or physical works milestone.",
        "source": "MCA-Nepal official procurement minutes",
        "sourceUrl": "https://mcanp.org/Content/GetPdf?filePath=%2FMCANP%2FSpecificProcurement%2F261215_Minutes_of_Offer_Opening_Distribution_Code.pdf&guid=26ebffc4-e52d-4d94-af6d-6f71cccd99ed&section=SpecificProcurement",
        "note": "US Embassy confirmed exact 30 Aug 2029 deadline and unchanged USD 747M compact: https://np.usembassy.gov/u-s-and-nepal-extend-mcc-compact-by-one-year-to-advance-key-infrastructure-investments-press-release/"
      }
    ],
    "updates": [
      {
        "date": "10 Dec 2026",
        "title": "Distribution code consultancy offers opened",
        "type": "Update",
        "text": "MCA-Nepal recorded five offers opened for ERC distribution and supply code consultancy under ETP reference MCA-N/ETP/QCBS/023. Procurement opening is not an award or physical works milestone."
      },
      {
        "date": "8 Dec 2026",
        "title": "Nepal and US formalise one-year no-cost extension to August 2029",
        "type": "Milestone",
        "text": "Following Finance Minister Dr. Swarnim Wagle's signature on 25 Nov 2026, MCC headquarters countersigned the amendment on 7 Dec 2026 ahead of the 8 Dec MCC Board meeting, formally extending the completion deadline to August 2029 within the unchanged $747M budget."
      },
      {
        "date": "29 Nov 2026",
        "title": "Cabinet clears formal request for 1-year no-cost compact extension",
        "type": "Milestone",
        "text": "The Cabinet authorized the Ministry of Finance to formally seek a one-year no-cost extension from the MCC Board (scheduled to meet 8 Dec 2026), shifting the target deadline from 30 Aug 2028 to Aug 2029 without raising Nepal's $197M share."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Kathmandu Valley Wholesale Water Supply Transmission (Phase 2)",
    "ministry": "Ministry of Infrastructure Development",
    "location": "Kathmandu Valley",
    "province": "Bagmati",
    "budget": "38.43B (NPC estimate)",
    "progress": 5.35,
    "status": "Delayed",
    "category": "Water",
    "description": "A separate national-pride transmission project listed alongside Melamchi in the NPC portfolio. The FY 2082/83 report records 5.35% cumulative physical progress.",
    "updated": "2 Dec 2026",
    "spent": "1.91B",
    "target": "FY 2085/86 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "changeLog": [
      {
        "date": "27 Nov 2026",
        "field": "Distribution works / ADB sector reform financing",
        "from": "NPC FY 2082/83 aggregate only (5.35%)",
        "to": "PID began 1,800 mm bulk pipeline installation at Sundarijal (Jun 2026); ADB approved $50M policy-based loan and $750k TA grant for Kathmandu Valley Water Sector Reform Programme (27 Nov 2026)",
        "source": "Project Implementation Directorate / Asian Development Bank, reported by The Rising Nepal and Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/11/27/adb-approves-50-million-loan-for-kathmandu-valley-water-sector-reforms",
        "note": "PID started laying a 1,800 mm distribution main at Sundarijal and invited tenders for network expansion in Bhaktapur, Kirtipur, Madhyapur Thimi, Kapan, Jorpati and Pepsi Cola (The Rising Nepal, 17 Jun 2026), alongside active ADB Loan 4534-NEP ($170M) Phase 2 works. On 27 Nov 2026, ADB approved a $50M policy-based loan for Subprogram 1 of utility and institutional reforms. NPC's 5.35% cumulative transmission progress remains unchanged."
      },
      {
        "date": "2 Dec 2026",
        "field": "Two Phase 2 distribution packages signed",
        "from": "Previous evidence retained in project history",
        "to": "PID reported five ADB Loan 4534 distribution packages totaling NPR 8.8483B; two contracts signed 2 Dec, three planned for 3 Dec (subsequent signing not independently verified).",
        "source": "PID chief and spokesperson, reported by Radio Nepal",
        "sourceUrl": "https://radionepalonline.com/2026/12/02/752702.html",
        "note": "Official 28 Oct intention for award for five packages: https://kuklpid.org.np/Content/Upload/document/tendernotice/Notice%20of%20Intention%20for%20Award%20of%20Contract%20for%20PID-SKV-DNI-1%20to%205.pdf#page=1; 5.35% aggregate NPC physical progress retained."
      }
    ],
    "updates": [
      {
        "date": "2 Dec 2026",
        "title": "Two Phase 2 distribution packages signed",
        "type": "Update",
        "text": "PID reported five ADB Loan 4534 distribution packages totaling NPR 8.8483B; two contracts signed 2 Dec, three planned for 3 Dec (subsequent signing not independently verified)."
      },
      {
        "date": "27 Nov 2026",
        "title": "ADB approves $50M valley water-sector reform loan alongside pipeline rollout",
        "type": "Update",
        "text": "ADB approved a $50M policy-based loan and $750k TA grant to consolidate Kathmandu Valley water utility governance alongside Phase 2 distribution works (including Sundarijal's 1,800 mm main begun in June 2026). NPC's 5.35% cumulative progress stays unchanged."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Melamchi Water Supply (Phase 1)",
    "ministry": "Ministry of Infrastructure Development",
    "location": "Melamchi → Sundarijal, Kathmandu Valley",
    "province": "Bagmati",
    "budget": "37.69B",
    "progress": 99.47,
    "status": "At risk",
    "category": "Water",
    "description": "26.5 km tunnel diverting Melamchi River water to Kathmandu. Monsoon damage interrupted supply in 2026; temporary diversion restoration is underway while permanent headworks remain planned.",
    "updated": "20 Dec 2026",
    "spent": "31.15B",
    "target": "FY 2086/87 (NPC estimate)",
    "source": "Melamchi Water Supply Development Board / Ministry of Water Supply, reported by Republica",
    "sourceUrl": "https://myrepublica.nagariknetwork.com/news/melamchi-water-diversion-started-plan-to-distribute-to-consumers-within-a-month",
    "image": "/images/projects/melamchi-water-supply-phase-1-01.webp",
    "gallery": [
      "/images/projects/melamchi-water-supply-phase-1-01.webp",
    ],
    "changeLog": [
      {
        "date": "20 Dec 2026",
        "field": "Temporary diversion restoration / water service",
        "from": "Supply interrupted by 2026 monsoon damage; permanent headworks targeted for June 2029",
        "to": "Sinohydro mobilised for a 28-day temporary diversion target; delivery remains unconfirmed",
        "source": "Ministry of Water Supply and MWSDB, reported by Republica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/news/melamchi-water-diversion-started-plan-to-distribute-to-consumers-within-a-month",
        "note": "Ministry secretary Suresh Acharya and board spokesperson Rajendra Prasad Pant reported that Sinohydro had signed an MoU for double-shift work and mobilised crews to restore temporary diversion within 28 days. Monsoon damage had halted the water supply; approximately 170 million litres per day is expected after diversion is restored, not confirmed as delivered. The permanent headworks schedule and NPC construction progress remain unchanged."
      },
      {
        "date": "10 Oct 2026",
        "field": "Operating status / permanent headworks",
        "from": "NPC FY 2082/83 snapshot (99.47%, status On track)",
        "to": "Dry-season-only supply from temporary intake; permanent headworks targeted for June 2029",
        "source": "Melamchi Water Supply Development Board, reported by The Standard",
        "sourceUrl": "https://nepalstandard.com/news/melamchi-water-temporary-intake-permanent-fix-2029",
        "note": "A July 2026 flood again damaged the temporary intake dam and shut the ~170 MLD supply to the valley after five monsoons dominated by the 2021 flood washout. The relocated permanent headworks (about 900 m upstream, mostly underground) is in final design (to be finalized around August 2026) with construction targeted by June 2029. KUKL is reviving a Shivapuri/Bagmati diversion and retendering the stalled Arubari reservoir as backups. The project carries 28 pending court cases and two Singapore arbitrations with the former Italian contractor CMC, with roughly रु 320M in legal costs so far."
      },
      {
        "date": "18 Dec 2026",
        "field": "Treatment-plant expansion / environmental clearance",
        "from": "Dry-season temporary intake supply; permanent headworks targeted for June 2029",
        "to": "Tree-felling clearance and inter-agency coordination initiated for additional treatment-plant structures on project-owned land at Sundarijal",
        "source": "Office of the Prime Minister and Council of Ministers, reported by OnlineKhabar",
        "sourceUrl": "https://english.onlinekhabar.com/melamchi-water-treatment-plan.html",
        "note": "OPMCM spokesperson Hem Raj Aryal announced on 18 Dec 2026 that the government is coordinating with national park authorities and the Ministry of Agriculture, Forests and Environment on tree-felling for additional Sundarijal treatment structures, alongside field inspections and a supplementary environmental assessment in the source area."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "20 Dec 2026",
        "title": "Temporary water diversion restoration targeted within 28 days",
        "type": "Update",
        "text": "Ministry secretary Suresh Acharya and board spokesperson Rajendra Prasad Pant reported that Sinohydro had signed an MoU for double-shift work and mobilised crews to restore temporary diversion within 28 days. Monsoon damage had halted the water supply; approximately 170 million litres per day is expected after diversion is restored, not confirmed as delivered. The permanent headworks schedule and NPC construction progress remain unchanged."
      },
      {
        "date": "18 Dec 2026",
        "title": "Tree-felling clearance begun for Sundarijal treatment expansion",
        "type": "Update",
        "text": "OPMCM spokesperson Hem Raj Aryal announced coordination with national park authorities and the forestry ministry to clear trees for additional water-treatment structures on project-owned land in Sundarijal, alongside field inspections and a supplementary source-area environmental assessment."
      },
      {
        "date": "15 Feb 2026",
        "title": "Phase 1 marked completed - water flowing",
        "type": "Milestone",
        "text": "Melamchi Board: 26.5 km tunnel under test, bulk water reaching Sundarijal treatment plant after 2021 flood repair."
      },
      {
        "date": "18 Aug 2025",
        "title": "Headworks reconstruction finished",
        "type": "Update",
        "text": "Flood-damaged headworks rebuilt; river diversion restored to 170 MLD capacity."
      },
      {
        "date": "14 Jul 2021",
        "title": "Alert - 2021 flood washout",
        "type": "Alert",
        "text": "Melamchi flood destroyed supply tunnel intake; project stalled 2 years, cost overrun रु 2.1B."
      }
    ]
  },
  {
    "name": "Gautam Buddha International Airport",
    "ministry": "Ministry of Culture, Tourism & Civil Aviation",
    "location": "Siddharthanagar, Rupandehi (Lumbini)",
    "province": "Lumbini",
    "budget": "6.82B",
    "progress": 100,
    "status": "Completed",
    "category": "Airport",
    "description": "Nepal’s second international gateway at Siddharthanagar, built for Buddhist pilgrimage traffic to Lumbini - still waiting for sustained scheduled international carriers.",
    "updated": "24 Dec 2026",
    "spent": "6.82B",
    "target": "Operational",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/gautam-buddha-international-airport-01.webp",
    "completionNote": "Ten years in the making. Started 2009 under the ADB South Asia Tourism Infrastructure Project; Chinese contractor awarded Oct 2014 with a 2017 completion target that slipped repeatedly. Final result: a 3,000 m runway handling the largest commercial jets and a 15,169 m² terminal for ~1M passengers/year. Opened 16 May 2022 - but the expected international carriers never materialised, and it still serves few regular international routes. A Nepal-Saudi Arabia bilateral air services agreement signed in early September 2026 formally opens this airport (and Pokhara) to Saudi carriers; none has started flying yet.",
    "changeLog": [
      {
        "date": "24 Dec 2026",
        "field": "Two-way Bhairahawa air route talks proposed",
        "from": "Previously recorded update: 26 Nov 2026",
        "to": "Two-way Bhairahawa air route talks proposed",
        "source": "Civil aviation ministry official, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/24/nepal-india-propose-january-talks-to-open-two-way-bhairahawa-air-route",
        "note": "A senior Nepali official reported India had proposed dates in January 2027 for consultations on a two-way cross-border route via Lucknow. The route is not confirmed open. Existing published aggregate figures are retained."
      },
      {
        "date": "9 Dec 2026",
        "field": "Domestic apron expansion / taxiway rehabilitation",
        "from": "Original airport completed and operational",
        "to": "Secondary airside works and partial taxiway closures announced; airport open for arrivals and departures",
        "source": "Civil Aviation Authority of Nepal, AIP Supplement 14/26",
        "sourceUrl": "https://e-aip.caanepal.gov.np/_uploads/_pdf/1ab498d8bd600e31c40ea2ec4a8d3413.pdf#page=1",
        "note": "CAAN AIP Supplement 14/26, effective immediately on 9 Dec 2026, confirms domestic apron expansion and partial taxiway construction/rehabilitation closures at the airport. Arrivals and departures remain open. These are secondary airside works, not a change to the completed original airport project or evidence of resumed scheduled international services."
      },
      {
        "date": "17 Sep 2026",
        "field": "Market access / utilization",
        "from": "Few regular international routes; chasing carriers repeatedly",
        "to": "Nepal-Saudi Arabia ASA finalized, opening this gateway and Pokhara airport to Saudi airlines; government also weighing manpower-company passenger campaigns",
        "source": "Ministry of Culture, Tourism & Civil Aviation, reported by Online Khabar / Aviation News Online",
        "sourceUrl": "https://www.onlinekhabar.com/2026/09/2019471/air-service-agreement-opens-pokhara-and-bhairahawa-airports-to-saudi-airlines",
        "note": "Ministry spokesperson Jaya Narayan Acharya: Saudi-designated carriers may serve Pokhara and Gautam Buddha airports; Nepal now holds 42 bilateral ASAs. No Saudi airline flies here yet (Himalaya Airlines and Nepal Airlines run Nepal-Saudi services themselves), and the government is preparing to engage manpower companies to lift passenger loads at both new airports - a stop-gap for the utilization problem that has dogged GBIA since opening. GBIA's own traffic history: all airlines' extra services when TIA was curtailed in late 2024, gone once TIA resumed full hours."
      },
      {
        "date": "26 Nov 2026",
        "field": "Air-route access (B-345)",
        "from": "One-way Kathmandu–Bhairahawa–Lucknow (B-345) Indian airspace constraint",
        "to": "Nepal and India signed an MoU to operate the Kathmandu–Bhairahawa–Lucknow route two-way; regular international flights still await technical protocols",
        "source": "Republica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/news/nepal-india-mou-raises-hope-for-bhairahawa-airport-operations-51-82.html",
        "note": "Reached during PM Balendra Shah's state visit to India, the MoU aims to convert the one-way B-345 route into a two-way corridor to ease takeoffs and landings at GBIA. Stakeholders cautioned that technical procedures and management arrangements still need follow-up talks before regular international flights resume."
      }
    ],
    "updates": [
      {
        "date": "24 Dec 2026",
        "title": "Two-way Bhairahawa air route talks proposed",
        "type": "News",
        "text": "A senior Nepali official reported India had proposed dates in January 2027 for consultations on a two-way cross-border route via Lucknow. The route is not confirmed open."
      },
      {
        "date": "9 Dec 2026",
        "title": "CAAN announces domestic apron expansion and taxiway works",
        "type": "Update",
        "text": "CAAN AIP Supplement 14/26, effective immediately on 9 Dec 2026, confirms domestic apron expansion and partial taxiway construction/rehabilitation closures at the airport. Arrivals and departures remain open. These are secondary airside works, not a change to the completed original airport project or evidence of resumed scheduled international services."
      },
      {
        "date": "26 Nov 2026",
        "title": "Nepal–India sign MoU for two-way Kathmandu–Bhairahawa–Lucknow air route",
        "type": "Milestone",
        "text": "Nepal and India agreed in an MoU to convert the one-way B-345 air route into a two-way corridor. Technical talks remain necessary before regular international carriers return to Bhairahawa."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Done",
        "date": "2024",
        "note": "Completion reported by project entity."
      },
      {
        "label": "Handover & operations",
        "state": "Done",
        "date": "2024",
        "note": "Operational status reported."
      }
    ]
  },
  {
    "name": "Pokhara International Airport",
    "ministry": "Ministry of Culture, Tourism & Civil Aviation",
    "location": "Chhinedanda, Pokhara (Gandaki)",
    "province": "Gandaki",
    "budget": "22B",
    "progress": 100,
    "status": "Completed",
    "category": "Airport",
    "description": "Gateway at Chhinedanda for Annapurna tourism - now with its first daily scheduled international service (Flydubai-Dubai since 23 September 2026) after years as an under-used white-elephant case.",
    "updated": "24 Dec 2026",
    "spent": "21.76B",
    "target": "Operational",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/pokhara-international-airport-03.webp",
    "completionNote": "Built by China CAMC Engineering under a 2013 agreement; financed by a रु 32.67B China EXIM concessional loan (~25% interest-free, rest at ~2% over 20 years), plus रु 5.62B from ADB and रु 1.67B from OPEC Fund. Delays came from the Rithepani hill flattening dispute and COVID-19. Inaugurated 1 Jan 2023; until September 2026 only charters and a halted Lhasa weekly served it, prompting 'white elephant' and debt-burden criticism (the $216M loan airport). From 23 September 2026 Flydubai flies a daily 166-seat Dubai-Pokhara roundtrip (codeshare with Emirates), the airport's first scheduled international commercial service.",
    "changeLog": [
      {
        "date": "24 Dec 2026",
        "field": "Dubai route carries more than 20,000 passengers",
        "from": "Previously recorded update: 25 Nov 2026",
        "to": "Dubai route carries more than 20,000 passengers",
        "source": "Airport general manager, reported by The Himalayan Times",
        "sourceUrl": "https://thehimalayantimes.com/business/pokhara-airport-handles-over-20800-passengers-on-dubai-route-in-three-months",
        "note": "Airport general manager reported 20,861 passenger journeys on the Dubai–Pokhara route since services began 23 Sep, including 10,869 inbound and 9,992 outbound; airport fee concessions continue until mid-September 2028. Existing published aggregate figures are retained."
      },
      {
        "date": "6 Oct 2026",
        "field": "First scheduled international service / corruption prosecution",
        "from": "No scheduled international passenger flights (charters only; weekly Lhasa service halted for low turnout in March 2025)",
        "to": "Flydubai launched daily Dubai-Pokhara service on 23 September 2026; former CAAN director general Sanjiv Gautam remains in custody as the corruption case proceeds",
        "source": "MCA - Kathmandu Post / OnlineKhabar / Nepal News",
        "sourceUrl": "https://kathmandupost.com/money/2026/09/25/pokhara-dubai-flights-take-off-can-the-216-million-airport-shake-off-its-debt-burden-tag",
        "note": "Flights: Boeing 737 MAX 8 (166 seats), first arrival 6:18pm on 23 September with 133 aboard, returning with 152; roughly 130-150 passengers each way in the first days, with a possible second daily rotation if demand holds. Government supports it with landing/parking/ground-handling waivers, an airline-lure promotion committee and a manpower-company passenger push. Corruption case: CIAA alleges consultancy costs were inflated under the EPC contract to रु 503.44M, costing CAAN रु 89.5M (plus a $2.8M irregularity alleged); the Special Court remanded Gautam on 16 June 2026 and the Supreme Court upheld custody on 6 October 2026 - prosecution is ongoing, allegations not yet adjudicated."
      },
      {
        "date": "25 Nov 2026",
        "field": "International passenger volume / carrier interest",
        "from": "Initial launch days of Flydubai Dubai–Pokhara service",
        "to": "13,474 passengers carried across 122 Flydubai flights over two months (8,115 outbound, 5,359 inbound); Buddha Air revived plans for international flights from Pokhara",
        "source": "Pokhara International Airport GM Jagannath Niraula via Khabarhub / Nepal Travel News",
        "sourceUrl": "https://english.khabarhub.com/2026/25/577004/",
        "note": "Tourism bodies pushed for local Indian NOC issuance in Pokhara to expand regional demand. Khabarhub's English copy printed 'September 20 and December 20' for the two-month tally ending late November."
      }
    ],
    "updates": [
      {
        "date": "24 Dec 2026",
        "title": "Dubai route carries more than 20,000 passengers",
        "type": "Update",
        "text": "Airport general manager reported 20,861 passenger journeys on the Dubai–Pokhara route since services began 23 Sep, including 10,869 inbound and 9,992 outbound; airport fee concessions continue until mid-September 2028."
      },
      {
        "date": "25 Nov 2026",
        "title": "Flydubai logs 13,474 passengers in first two months; Buddha Air eyes international routes",
        "type": "Update",
        "text": "PIA reported 13,474 passengers (8,115 outbound, 5,359 inbound) across 122 Flydubai flights on the Dubai–Pokhara–Dubai route over two months, while Buddha Air revived plans to operate international services from Pokhara."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Done",
        "date": "2024",
        "note": "Completion reported by project entity."
      },
      {
        "label": "Handover & operations",
        "state": "Done",
        "date": "2024",
        "note": "Operational status reported."
      }
    ]
  },
  {
    "name": "Upper Tamakoshi Hydropower (456 MW)",
    "ministry": "Nepal Electricity Authority",
    "location": "Gaurishankar, Dolakha (Tamakoshi River)",
    "province": "Bagmati",
    "budget": "49B",
    "progress": 100,
    "status": "Completed",
    "category": "Hydropower",
    "description": "Largest run-of-the-river plant in Nepal (456 MW, 2,281 GWh/yr) sited in Gaurishankar Conservation Area near the Tibet border.",
    "updated": "29 Dec 2026",
    "spent": "49B",
    "target": "Operational",
    "source": "Upper Tamakoshi Hydropower Ltd, reported by Spotlight / Urja Khabar / OnlineKhabar",
    "sourceUrl": "https://www.spotlightnepal.com/2026/08/22/tamamakoshi-makes-profit-interest-rates-decline/",
    "image": "/images/projects/upper-tamakoshi-hydropower-456-mw-05.webp",
    "management": {
      "agency": "Upper Tamakoshi Hydropower Ltd (UTKHPL) - NEA subsidiary (41% NEA stake)",
      "person": "Purna Gopal Ranjit (acting CEO)",
      "note": "NEA holds 41%, NTC 6%, CIT 2% and RBS 2%; these four state entities hold 51% combined. Official company ownership profile."
    },
    "contractors": [
      {
        "name": "Sinohydro Corporation",
        "packages": "Civil works (dam, headworks, tunnels, powerhouse)",
        "origin": "China",
        "note": "Sinohydro is part of the PowerChina group; its corporate site was unreachable from our server at verification time, so no link is listed."
      },
      {
        "name": "Andritz AG",
        "packages": "Electro-mechanical (turbines, generators)",
        "origin": "Austria",
        "website": "https://www.andritz.com"
      },
      {
        "name": "KEC International",
        "packages": "Transmission line",
        "origin": "India (RPG Group)",
        "note": "Company site could not be verified from our server at record time; no link is listed."
      }
    ],
    "completionNote": "Nepal's largest run-of-river power plant, financed by NEA, EPF, CIT, Nepal Telecom, RBB and NBL. Began in 2011 after an earlier target; the 2015 earthquakes damaged the access road and later delays pushed completion to 2021. The NPC portfolio lists a revised project cost of रु 49B; this tracker uses that official project-cost figure. First unit synchronised 5 Jul 2021. Contractors: Sinohydro (civil), Andritz (electro-mechanical), KEC International (transmission).",
    "changeLog": [
      {
        "date": "22 Aug 2026",
        "field": "Operating company finances / monsoon damage",
        "from": "Four consecutive loss years",
        "to": "On track for its first ~रु 1B profit in FY 2082/83; flood repairs under way",
        "source": "Acting CEO Purna Gopal Ranjit, reported by Spotlight",
        "sourceUrl": "https://www.spotlightnepal.com/2026/08/22/tamamakoshi-makes-profit-interest-rates-decline/",
        "note": "Hydrology penalties that reached रु 220M in FY 2081/82 (about रु 1B over four years) stopped entirely in FY 2082/83, the long-term loan rate was cut from 8.25% to 6.75% (fixed ~3 years, saving ~रु 750M/yr), and electricity revenue improved - the company expects its first profitable full year since listing. Monsoon floods forced an unscheduled 10-hour reservoir flushing shutdown on 9 Aug 2026 and रु 250M has gone into repairing flood-damaged structures (right settling basin, landslide prevention). The Rolwaling river diversion (250 m main tunnel opened) is the main dry-season lever: +212 GWh/yr and ~15% more dry-season output, with an in-service date that depends on when explosives logistics resume."
      },
      {
        "date": "18 Nov 2026",
        "field": "Q1 FY 2026/27 earnings / India export approval",
        "from": "FY 2082/83 turnaround outlook; India export barred over Chinese civil contractor",
        "to": "Q1 net profit रु 1.65B on रु 3.94B power sales; Nepal moved to seek Indian export approval during PM's India visit",
        "source": "Upper Tamakoshi Q1 filing via Urja Khabar; OnlineKhabar",
        "sourceUrl": "https://english.onlinekhabar.com/nepal-india-approval-upper-tamakoshi.html",
        "note": "UTL posted रु 1.65B net profit for Q1 FY 2026/27 (mid-Jul to mid-Oct, -2% YoY as finance costs rose from रु 1.04B to रु 1.14B on रु 66.57B long-term debt), while power revenue climbed from रु 3.85B to रु 3.94B. On 18 Nov 2026 OnlineKhabar reported Kathmandu prepared to raise India's refusal to buy power from projects built by Chinese contractors (Sinohydro) during PM Balendra Shah's India visit."
      },
      {
        "date": "29 Dec 2026",
        "field": "Developer ownership corrected against official company profile",
        "from": "Previous evidence retained in project history",
        "to": "NEA holds 41% of Upper Tamakoshi Hydropower Ltd, not 100%. Other state entities NTC, CIT and RBS together hold 10%, taking the four state entities to 51%.",
        "source": "Upper Tamakoshi Hydropower Ltd official introduction",
        "sourceUrl": "https://utkhpl.org.np/introduction/",
        "note": "Reviewed 29 Dec; correction to tracker ownership wording, not a newly announced ownership transaction."
      }
    ],
    "updates": [
      {
        "date": "29 Dec 2026",
        "title": "Developer ownership corrected against official company profile",
        "type": "Update",
        "text": "NEA holds 41% of Upper Tamakoshi Hydropower Ltd, not 100%. Other state entities NTC, CIT and RBS together hold 10%, taking the four state entities to 51%."
      },
      {
        "date": "18 Nov 2026",
        "title": "Q1 profit hits रु 1.65B; Nepal pushes for India power-export clearance",
        "type": "Update",
        "text": "UTL earned रु 1.65B net profit on रु 3.94B electricity sales in Q1 FY 2026/27 while carrying रु 66.57B in long-term debt, and Nepal prepared to seek Indian market approval for Upper Tamakoshi power despite Sinohydro's civil-works role."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Done",
        "date": "2024",
        "note": "Completion reported by project entity."
      },
      {
        "label": "Handover & operations",
        "state": "Done",
        "date": "2024",
        "note": "Operational status reported."
      }
    ]
  },
  {
    "name": "Siddhababa Tunnel (1,126 m)",
    "ministry": "Department of Roads",
    "location": "Dobhan, Palpa (Siddhartha Highway)",
    "province": "Lumbini",
    "budget": "7.34B",
    "budgetNote": "Reported EPC contract amount.",
    "progress": 71.12,
    "status": "At risk",
    "category": "Highway",
    "description": "1,126 m Himalayan bypass on Siddhartha Highway - EPC by China State Construction (CSCEC) to end landslide closures at Siddhababa.",
    "updated": "22 Dec 2026",
    "spent": "3B",
    "spentNote": "Approximate amount reported by the Project Office through the January 2025 tunnel breakthrough; newer reports do not publish a cumulative NPR total.",
    "target": "March 2027 (traffic-opening target; final works separate)",
    "source": "Siddhababa Tunnel Project Office, reported by The Himalayan Times",
    "sourceUrl": "https://thehimalayantimes.com/nepal/siddhartha-highway-to-close-for-seven-hours-nightly-until-january-20",
    "image": "/images/projects/siddhababa-tunnel-1-126-m-01.webp",
    "gallery": [
      "/images/projects/siddhababa-tunnel-1-126-m-01.webp",
      "/images/projects/siddhababa-tunnel-1-126-m-02.webp"
    ],
    "management": {
      "agency": "Department of Roads - Siddhababa Tunnel Project Office (Dobhan, Palpa)",
      "person": "Nisha Belbase (acting project chief, reported Dec 2026)",
      "note": "Siddhartha Highway's single-tube tunnel (1,126 m) with three emergency bypass tunnels; EPC delivery."
    },
    "contractors": [
      {
        "name": "China State Construction Engineering Corporation (CSCEC)",
        "packages": "EPC design-build contract (रु 7.34B)",
        "origin": "China",
        "website": "https://www.cscec.com"
      }
    ],
    "changeLog": [
      {
        "date": "22 Dec 2026",
        "field": "Physical progress / Opening target",
        "from": "progress: 70.26; target: Apr 2027 (contract)",
        "to": "progress: 71.12; target: March 2027 (traffic-opening target; final works separate)",
        "source": "Siddhababa Project Office, reported by The Himalayan Times",
        "sourceUrl": "https://thehimalayantimes.com/nepal/siddhartha-highway-to-close-for-seven-hours-nightly-until-january-20",
        "note": "Acting chief reported 71.12% cumulative physical progress and 63.55% financial progress by late November. Traffic now expected around March 2027, distinct from final contract completion. The cumulative rupee spend is not newly reported."
      },
      {
        "date": "4 Nov 2026",
        "field": "Physical progress / traffic opening",
        "from": "69.57% physical; traffic opening targeted for mid-Dec 2026",
        "to": "70.26% physical; opening pushed to mid-Jan 2027 after flood-related equipment delays",
        "source": "Siddhababa Tunnel Project Office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/11/04/floods-push-back-siddhababa-tunnel-opening-to-mid-january",
        "note": "The project office reported 63.55% financial progress. Replacement electromechanical equipment was delayed in transit after the August floods."
      },
      {
        "date": "Jan 2025",
        "field": "Cumulative construction expenditure (approximate)",
        "from": "Unavailable",
        "to": "रु 3B approx. (partial; through tunnel breakthrough)",
        "source": "Siddhababa Tunnel Project Office, reported by Republica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/index.php/news/breakthrough-achieved-in-siddhababa-tunnel-679381ecd758d.html",
        "note": "The Project Office reported approximately रु 3 billion spent at the January 2025 breakthrough. Later reports give financial progress percentages, including 63.55% in September 2026, but no newer cumulative NPR amount; this is therefore a dated partial amount, not the current total."
      },
      {
        "date": "23 Sep 2026",
        "field": "Physical progress / opening timeline",
        "from": "65% physical (Dec 2025)",
        "to": "69.57% physical, 63.55% financial; traffic opening target moved to mid-Dec 2026",
        "source": "Siddhababa Tunnel Project Office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/province-no-5/2026/09/23/flood-destroys-equipment-pushing-back-siddhababa-tunnel-opening",
        "note": "Main-tunnel excavation, support, lining (1,126 m including the 1,089 m bore and road surfacing) and all three emergency bypass tunnels are complete; only demonstration electromechanical work remains. The 2026 Bhotekoshi floods swept away project equipment in transit via the Kerung border, forcing replacements through Korala and pushing the traffic-opening target from mid-November to mid-December 2026. Progress is 6.73 percentage points behind the 76.30% FY target after two months of near-stall (69.25% → 69.57% since mid-July); the 780 m rock shed, rockfall barrier and slope-protection works follow once traffic opens."
      },
      {
        "date": "22 Dec 2026",
        "field": "Construction traffic management",
        "from": "70.26% physical; mid-Jan 2027 opening target (4 Nov 2026)",
        "to": "One-month nightly highway closure (10 PM–5 AM, 22 Dec 2026–20 Jan 2027) imposed for rock slope cutting and widening",
        "source": "Siddhababa Tunnel Project Office, reported by Meroauto",
        "sourceUrl": "https://www.en.meroauto.com/siddhartha-highway-to-face-seven-hour-daily-closure-for-one-month-effective-today/",
        "note": "Applies to all traffic except emergency vehicles (fire engines, ambulances, hearses and emergency response vehicles). The separate physical progress update reported on 22 Dec supersedes the earlier 70.26% figure."
      }
    ],
    "updates": [
      {
        "date": "22 Dec 2026",
        "title": "Physical works reach 71.12%; traffic target moves to March 2027",
        "type": "Alert",
        "text": "Acting chief reported 71.12% cumulative physical progress and 63.55% financial progress by late November. Traffic now expected around March 2027, distinct from final contract completion. The cumulative rupee spend is not newly reported."
      },
      {
        "date": "22 Dec 2026",
        "title": "One-month nighttime highway closure begins for slope cutting",
        "type": "Update",
        "text": "The project office imposed a seven-hour nightly traffic closure (10:00 PM to 5:00 AM, 22 Dec 2026 to 20 Jan 2027) along the Siddhartha Highway near the tunnel site for rock slope cutting and road widening, with emergency vehicles exempted."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Lumbini Area Development",
    "ministry": "Ministry of Culture, Tourism & Civil Aviation",
    "location": "Lumbini, Rupandehi (UNESCO World Heritage)",
    "province": "Lumbini",
    "budget": "13.26B",
    "progress": 90.5,
    "status": "On track",
    "category": "Heritage",
    "description": "Master-plan upgrading of the Buddha birthplace - monasteries, museum, sacred garden and pilgrimage circuit.",
    "updated": "26 Dec 2026",
    "spent": "9.16B",
    "target": "FY 2083 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/lumbini-area-development-01.webp",
    "changeLog": [
      {
        "date": "26 Dec 2026",
        "field": "NPC reconsiders national-pride portfolio",
        "from": "Previously recorded update: 5 Dec 2026",
        "to": "NPC reconsiders national-pride portfolio",
        "source": "National Planning Commission member Arjun Jung Thapa, Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "The NPC is reviewing whether mature heritage programmes should remain designated as national-pride projects. Lumbini was discussed in the interview, not declared delisted. Existing published aggregate figures are retained."
      },
      {
        "date": "5 Dec 2026",
        "field": "Regional roadmap / master-plan enforcement",
        "from": "NPC FY 2082/83 aggregate only (90.5%)",
        "to": "Greater Lumbini Area (~रु 12.5B) common roadmap adopted (Sep 2026); LDT issued 7-day demolition/encroachment notice in Western Monastic Zone (5 Dec 2026)",
        "source": "The Rising Nepal / RSS via Niguro",
        "sourceUrl": "https://www.niguro.com/news/lumbini-monastery-encroachment-us-organisation",
        "note": "An international conference on 21 Sep 2026 set a shared roadmap for the ~रु 12.5B Greater Lumbini Area Development Project linking Lumbini, Tilaurakot, Devdaha and Ramgram. On 5 Dec 2026, Lumbini Development Trust ordered US-based Rangrig Yeshe Inc. to remove unapproved Western Monastic Zone structures within seven days and finish its 2013-contracted monastery within six months. NPC's 90.5% Master Plan progress figure remains unchanged."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "NPC reconsiders national-pride portfolio",
        "type": "News",
        "text": "The NPC is reviewing whether mature heritage programmes should remain designated as national-pride projects. Lumbini was discussed in the interview, not declared delisted."
      },
      {
        "date": "5 Dec 2026",
        "title": "LDT enforces master-plan rules in Western Monastic Zone; regional roadmap set",
        "type": "Update",
        "text": "Lumbini Development Trust gave a US-based organization seven days to clear unapproved structures in the Western Monastic Zone and six months to finish its 2013 monastery project, following September's Greater Lumbini Area (~रु 12.5B) development roadmap."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Pashupati Area Development",
    "ministry": "Ministry of Culture, Tourism & Civil Aviation",
    "location": "Pashupatinath, Kathmandu (UNESCO World Heritage)",
    "province": "Bagmati",
    "budget": "2.27B",
    "progress": 98.33,
    "status": "At risk",
    "category": "Heritage",
    "description": "264 ha sacred precinct around Pashupatinath Temple plus Gothatar annex - 518 structures, 70% needing post-quake reconstruction.",
    "updated": "26 Dec 2026",
    "spent": "870M (partial, through FY 2077/78)",
    "target": "Continuous (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/pashupati-area-development-01.webp",
    "changeLog": [
      {
        "date": "26 Dec 2026",
        "field": "NPC reviews heritage project designation",
        "from": "Previously recorded update: 4 Dec 2026",
        "to": "NPC reviews heritage project designation",
        "source": "National Planning Commission member Arjun Jung Thapa, Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "The project was discussed during the commission's review of national-pride designations. The interview confirms consideration rather than a legal or administrative decision to remove it. Existing published aggregate figures are retained."
      },
      {
        "date": "FY 2077/78 (2020/21)",
        "field": "Cumulative expenditure",
        "from": "Unavailable",
        "to": "रु 870M (partial, through FY 2077/78)",
        "source": "Office of the Auditor General, 58th Annual Report",
        "sourceUrl": "https://oag.gov.np/site_uploads/bg1-Some%20sections%20of%20Annual%20Report%202078%20English%20Version..pdf",
        "note": "The national pride projects table reports NPR 0.87 billion total expenditure to date. This is a historical audited snapshot, not a current cumulative total. It is below the report's NPR 2.01 billion estimated cost; this snapshot does not establish current budget status."
      },
      {
        "date": "4 Dec 2026",
        "field": "Property governance / crematorium operations",
        "from": "Long-running Gaushala Dharamshala dispute; 3 electric crematorium units installed",
        "to": "Supreme Court upheld PADT's sole ownership of Gaushala Dharamshala (20 Nov 2026); two of three electric crematorium machines remain broken down (4 Dec 2026)",
        "source": "OnlineKhabar / RSS via Ratopati",
        "sourceUrl": "https://english.onlinekhabar.com/court-upholds-padt-ownership-gaushala-dharamshala.html",
        "note": "On 20 Nov 2026 the Supreme Court dismissed Marwari Sewa Samiti's review petition, affirming district and high court rulings that PADT solely owns Gaushala Dharamshala. Separately, RSS/Ratopati (4 Dec 2026) reported only one of three electric crematoriums at Pashupati is working (with intermittent outages) while a CIAA procurement-irregularity case proceeds in the Special Court. NPC's 98.33% figure stands unchanged."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "NPC reviews heritage project designation",
        "type": "News",
        "text": "The project was discussed during the commission's review of national-pride designations. The interview confirms consideration rather than a legal or administrative decision to remove it."
      },
      {
        "date": "4 Dec 2026",
        "title": "Crematorium outages persist after SC backs PADT on Gaushala Dharamshala",
        "type": "Alert",
        "text": "Only one of three electric crematorium machines at Pashupati remains operational amid an ongoing CIAA Special Court case, following the Supreme Court's 20 Nov 2026 ruling affirming PADT's sole ownership of Gaushala Dharamshala."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Sikta Irrigation Project",
    "ministry": "Department of Water Resources and Irrigation",
    "location": "Banke, Lumbini - Rapti River",
    "province": "Lumbini",
    "budget": "52.89B",
    "progress": 51,
    "status": "Delayed",
    "category": "Irrigation",
    "description": "42,700 ha command in Banke, Western Terai - canal breached by dispersive soil in 2016, now half-built after 21 years.",
    "updated": "14 Dec 2026",
    "spent": "24.33B",
    "target": "FY 2089/90 (NPC estimate)",
    "source": "Ministry of Energy action plan, reported by The Rising Nepal / Republica",
    "sourceUrl": "https://myrepublica.nagariknetwork.com/index.php/news/national-pride-irrigation-projects-to-be-completed-within-five-years-81-68.html",
    "image": "/images/projects/sikta-irrigation-project-01.webp",
    "changeLog": [
      {
        "date": "14 Dec 2026",
        "field": "Parliamentary delegation examines delivery delays",
        "from": "Previously recorded update: 5 Nov 2026",
        "to": "Parliamentary delegation examines delivery delays",
        "source": "Parliamentary subcommittee and project director, reported by NewsPolar",
        "sourceUrl": "https://enewspolar.com/parliamentary-subcommittee-concerned-over-delay-in-sikta-irrigation-project/",
        "note": "A Public Accounts subcommittee visited the project and discussed delayed works and staffing constraints with project director Raju Acharya. No new whole-project progress figure was published. Existing published aggregate figures are retained."
      },
      {
        "date": "19 Aug 2026",
        "field": "Completion plan / irrigation coverage",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "Action plan targets completion within 5 years; about 25,000 of 42,700 ha irrigated; revised master plan costs रु 52.64-53B",
        "source": "Ministry of Energy action plan, reported by Republica; earlier detail by The Rising Nepal",
        "sourceUrl": "https://risingnepaldaily.com/news/79037",
        "note": "The ministry's August 2026 plan puts Sikta at 51% physical / 44% financial with about 25,000 of 42,700 ha commanded and orders completion within five years (the project-level revised master plan had already set FY 2032/33). Dispersive remains the main technical problem, to be resolved through a dedicated study. FY budget pressure is chronic: of the रु 3.3B budgeted for FY 2025/26 only रु 1.57B arrived, and रु 857.79M was spent by mid-April per the project office (total spend ~रु 23.8-24.3B across sources)."
      },
      {
        "date": "5 Nov 2026",
        "field": "FY 2026/27 Q1 physical target",
        "from": "No Q1 result recorded",
        "to": "80.2% of quarterly physical target achieved",
        "source": "Department of Water Resources and Irrigation, reported by Nepal News",
        "sourceUrl": "https://english.nepalnews.com/s/nation/irrigation-projects-spend-rs-2-39-billion-in-first-quarter-achieve-strong-physical-progress/",
        "note": "Quarterly target attainment is not the project's cumulative physical progress; the tracked cumulative figure remains 51% from the ministry action plan."
      },
      {
        "date": "1 Nov 2026",
        "field": "Irrigation coverage / tender activity",
        "from": "About 25,000 of 42,700 ha irrigated (Aug 2026 ministry plan)",
        "to": "A further 100 ha reported served; four contracts worth NPR 540.3M tendered, with a 300-ha near-term target",
        "source": "Department of Water Resources and Irrigation, reported by Urja Khabar",
        "sourceUrl": "https://urjakhabar.com/en/news/0111543538"
      }
    ],
    "updates": [
      {
        "date": "14 Dec 2026",
        "title": "Parliamentary delegation examines delivery delays",
        "type": "Alert",
        "text": "A Public Accounts subcommittee visited the project and discussed delayed works and staffing constraints with project director Raju Acharya. No new whole-project progress figure was published."
      },
      {
        "date": "5 Nov 2026",
        "title": "Reached 80.2% of first-quarter physical target",
        "type": "Update",
        "text": "The Department of Water Resources and Irrigation reported Sikta delivered 80.2% of its physical target for FY 2026/27 Q1. This is quarterly target attainment, not cumulative project completion."
      },
      {
        "date": "1 Nov 2026",
        "title": "Irrigation extended to another 100 hectares",
        "type": "Milestone",
        "text": "The department reports 100 additional hectares served. Four contracts worth NPR 540.3 million were tendered; the project targets 300 more hectares by mid-January 2027."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Bheri Babai Diversion Multipurpose Project",
    "ministry": "Ministry of Energy, Water Resources & Irrigation",
    "location": "Surkhet-Bardiya (Bheri → Babai tunnel)",
    "province": "Karnali",
    "budget": "33.2B",
    "progress": 70,
    "status": "At risk",
    "category": "Irrigation",
    "description": "12 km tunnel feeding Bheri water into Babai to irrigate Banke/Bardiya and generate 48 MW - ordered finished within 2 years.",
    "updated": "1 Nov 2026",
    "spent": "19.3B",
    "target": "FY 2087/88 (NPC estimate)",
    "source": "Bheri-Babai Diversion project office, reported by Kantipur / Ministry of Energy action plan",
    "sourceUrl": "https://ekantipur.com/karnali-pradesh/2026/10/09/only-70-percent-of-the-work-on-the-bheri-babai-diversion-is-complete-with-the-goal-of-completing-it-in-three-years-44-49.html",
    "image": "/images/projects/bheri-babai-diversion-multipurpose-project-01.webp",
    "management": {
      "agency": "Bheri-Babai Diversion Multipurpose Project Office (DoWRI), Surkhet",
      "note": "The 12 km tunnel was completed with a Robbins double-shield TBM; civil, hydromechanical and electromechanical packages remain open and the civil contract has already run past its expiry."
    },
    "changeLog": [
      {
        "date": "09 Oct 2026",
        "field": "Physical / financial progress",
        "from": "67% physical (NPC, FY 2082/83)",
        "to": "70% physical, 57% financial; revised schedule targets completion in FY 2087/88",
        "source": "Bheri-Babai project information officer Hari Bahadur Thapa, reported by Kantipur",
        "sourceUrl": "https://ekantipur.com/karnali-pradesh/2026/10/09/only-70-percent-of-the-work-on-the-bheri-babai-diversion-is-complete-with-the-goal-of-completing-it-in-three-years-44-49.html",
        "note": "The 12 km main tunnel was finished ahead of schedule years ago, but the civil package (dam site and powerhouse structures, रु 6.88B contract) is only 48% done against a contract that expired in Saun 2080, hydromechanical 60% and electromechanical 55%, with turbine and generator equipment manufactured but not installed. COVID, material shortages and a blacklisted consultant dragged works; the revised work plan allows two to three more years. The Energy Ministry's August 2026 action plan directs completion within two to three dry seasons (about रु 33.2B revised total, रु 19.3B spent)."
      },
      {
        "date": "1 Nov 2026",
        "field": "Current-year irrigation works / reported progress basis",
        "from": "70% cumulative physical progress (project office, Oct 2026)",
        "to": "Four tenders worth NPR 610M planned by end-Poush; separate 3.4% Bhadra-period figure has unclear scope",
        "source": "Department of Water Resources and Irrigation, reported by Urja Khabar",
        "sourceUrl": "https://urjakhabar.com/en/news/0111543538",
        "note": "Do not replace the 70% overall project figure with 3.4%: the article does not explain how the Bhadra-period figure is scoped."
      }
    ],
    "updates":     [
      {
        "date": "1 Nov 2026",
        "title": "New tenders planned for irrigation works",
        "type": "Update",
        "text": "The irrigation department planned four tenders worth NPR 610 million by the end of Poush. A separate report gives 3.4% physical progress as of end-Bhadra but does not clarify its measurement basis; the project office's 70% cumulative figure remains the tracked headline."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Babai Irrigation Project",
    "ministry": "Department of Water Resources and Irrigation",
    "location": "Bardiya, Lumbini - Babai River",
    "province": "Lumbini",
    "budget": "26.69B",
    "progress": 85,
    "status": "On track",
    "category": "Irrigation",
    "description": "Year-round irrigation for 36,000 ha in Bardiya; approximately 29,000 ha served as of December 2026.",
    "updated": "15 Dec 2026",
    "spent": "18.5B approx.",
    "target": "FY 2085/86 (NPC estimate)",
    "source": "Babai project director Gopal Sharma, reported by The Himalayan Times",
    "sourceUrl": "https://thehimalayantimes.com/nepal/babai-irrigation-project-reaches-final-stretch-in-bardiya",
    "image": "/images/projects/babai-irrigation-project-01.webp",
    "changeLog": [
      {
        "date": "15 Dec 2026",
        "field": "Physical progress / Cumulative expenditure",
        "from": "progress: 81.97; spent: 18.21B",
        "to": "progress: 85; spent: 18.5B approx.",
        "source": "Babai project director Gopal Sharma, reported by The Himalayan Times",
        "sourceUrl": "https://thehimalayantimes.com/nepal/babai-irrigation-project-reaches-final-stretch-in-bardiya",
        "note": "The project director reported approximately NPR 18.5 billion spent by the end of Kartik (mid-November 2026) and 85% physical completion. Around 29,000 of the intended 36,000 hectares receive irrigation; 38 km of the 41.4 km western main canal is built."
      },
      {
        "date": "19 Aug 2026",
        "field": "Completion plan",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "Ministry action plan targets completion by FY 2085/86 (~2028/29) within three dry seasons; 6 stalled contracts scrapped Jan 2026",
        "source": "Ministry of Energy, Water Resources & Irrigation action plan, reported by The Rising Nepal",
        "sourceUrl": "https://risingnepaldaily.com/news/85224",
        "note": "The August 2026 action plan confirms 81.97% physical / 68.23% financial with रु 18.21B spent of रु 26.69B and 28,800 of 36,000 ha irrigated, ordering completion within the next three dry seasons as part of a five-year plan for six pride irrigation projects. Separately, six contracts under the project were cancelled in January 2026 as sick contracts after years without progress."
      },
      {
        "date": "5 Nov 2026",
        "field": "FY 2026/27 Q1 progress / service extension",
        "from": "No current-fiscal-year update recorded",
        "to": "81.8% of quarterly physical target achieved; 50 additional hectares served",
        "source": "Department of Water Resources and Irrigation, reported by Nepal News / Urja Khabar",
        "sourceUrl": "https://english.nepalnews.com/s/nation/irrigation-projects-spend-rs-2-39-billion-in-first-quarter-achieve-strong-physical-progress/",
        "note": "The quarterly percentage is not cumulative project completion. The cumulative 81.97% is the earlier NPC FY 2082/83 figure."
      }
    ],
    "updates": [
      {
        "date": "15 Dec 2026",
        "title": "Cumulative physical progress reaches 85%",
        "type": "Update",
        "text": "The project director reported approximately NPR 18.5 billion spent by the end of Kartik (mid-November 2026) and 85% physical completion. Around 29,000 of the intended 36,000 hectares receive irrigation; 38 km of the 41.4 km western main canal is built."
      },
      {
        "date": "5 Nov 2026",
        "title": "Reached 81.8% of first-quarter physical target",
        "type": "Update",
        "text": "The Department of Water Resources and Irrigation reported Babai delivered 81.8% of its physical target for FY 2026/27 Q1. Separately, the project added irrigation coverage to 50 hectares and targets 300 more hectares by mid-January 2027."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "spentNote": "Approximate cumulative project expenditure through end-Kartik 2083 (mid-November 2026), reported by the project director."
  },
  {
    "name": "Rani Jamara Kulariya Irrigation Project",
    "ministry": "Department of Water Resources and Irrigation",
    "location": "Kailali, Sudurpashchim (Karnali basin)",
    "province": "Sudurpashchim",
    "budget": "28.78B (NPC estimate)",
    "budgetNote": "NPC est. for phases 1-2; the July 2026 expanded-scope total is about रु 51.33B once the रु 21.74B Patharaiya-Kandra extension is added (reported by Kathmandu Post).",
    "progress": 76,
    "status": "At risk",
    "category": "Irrigation",
    "description": "Modernisation of the historic farmer-built canal system in Kailali; the completed first two phases now support year-round irrigation across more than 14,300 hectares, with the final extension still pending.",
    "updated": "23 Nov 2026",
    "spent": "21.33B",
    "target": "FY 2087/88 (NPC estimate)",
    "source": "Ministry of Energy action plan, reported by Republica / Kathmandu Post",
    "sourceUrl": "https://kathmandupost.com/money/2026/07/27/land-disputes-stall-final-phase-of-rs51-billion-rani-jamara-kulariya-irrigation-project",
    "image": "/images/projects/rani-jamara-kulariya-irrigation-project-01.webp",
    "changeLog": [
      {
        "date": "23 Nov 2026",
        "field": "World Bank confirms modernised irrigation reach",
        "from": "Previously recorded update: 5 Nov 2026",
        "to": "World Bank confirms modernised irrigation reach",
        "source": "World Bank feature and project outcomes",
        "sourceUrl": "https://www.worldbank.org/en/news/feature/2026/11/23/where-tradition-meets-transformation-nepal-s-rani-jamara-kulariya-story",
        "note": "The financier documented water access across more than 14,300 hectares of farmland throughout the year, benefiting over 157,000 people in roughly 25,000 households. The result covers the completed first two phases rather than completion of the final extension. Existing published aggregate figures are retained."
      },
      {
        "date": "27 Jul 2026",
        "field": "Final-phase status / cost estimate",
        "from": "Phase 1-2 reporting only (74.8% NPC)",
        "to": "76% physical / 74% financial; final phase stalled on the Ghodaghodi land dispute; expanded-scope estimate रु 51.33B",
        "source": "Rani Jamara Kulariya project office, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/07/27/land-disputes-stall-final-phase-of-rs51-billion-rani-jamara-kulariya-irrigation-project",
        "note": "Phase 1 and 2 works are essentially done and the 4.71 MW plant is built (operating modality being finalised), extending reliable year-round irrigation to about 14,300 ha, but the Patharaiya-Kandra extension (17,500 ha more) has not begun because compensation talks in Ghodaghodi Municipality-2 failed. Cost has grown to about रु 51.33B with the expanded scope; the FY 2025/26 allocation was cut from रु 2.14B to रु 1.43B mid-year (51% spent). The ministry's August 2026 action plan reiterates a five-year window and pegs irrigation transfers at 38,300 ha target / 13,200 ha reached; a World Bank-supported canal expansion (~$137M, 18,000 ha more) is in preparation."
      },
      {
        "date": "5 Nov 2026",
        "field": "FY 2026/27 Q1 progress",
        "from": "No current-fiscal-year update recorded",
        "to": "71% of quarterly physical target achieved; six contracts worth NPR 1.33B tendered",
        "source": "Department of Water Resources and Irrigation, reported by Nepal News",
        "sourceUrl": "https://english.nepalnews.com/s/nation/irrigation-projects-spend-rs-2-39-billion-in-first-quarter-achieve-strong-physical-progress/",
        "note": "Quarterly target attainment is not comparable with the 76% cumulative figure reported for the expanded whole project in July 2026."
      }
    ],
    "updates": [
      {
        "date": "23 Nov 2026",
        "title": "World Bank confirms modernised irrigation reach",
        "type": "Update",
        "text": "The financier documented water access across more than 14,300 hectares of farmland throughout the year, benefiting over 157,000 people in roughly 25,000 households. The result covers the completed first two phases rather than completion of the final extension."
      },
      {
        "date": "5 Nov 2026",
        "title": "Reached 71% of first-quarter physical target",
        "type": "Update",
        "text": "The department reported 71% of the project's FY 2026/27 Q1 physical target achieved. Six contracts worth about NPR 1.33 billion were tendered. These current-year measures are separate from the project's cumulative progress."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Done",
        "date": "2024",
        "note": "No open issue found in latest indexed update."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Latest update",
        "note": "Physical progress is based on the latest published progress report."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Sunkoshi Marin Diversion Multipurpose Project",
    "ministry": "Ministry of Energy, Water Resources & Irrigation",
    "location": "Sindhuli → Sarlahi (Sunkoshi → Marin)",
    "province": "Bagmati",
    "budget": "61.65B",
    "progress": 37.81,
    "status": "Delayed",
    "category": "Irrigation",
    "description": "13.3 km tunnel diverting 67 cumecs of Sunkoshi water to Marin to irrigate 122,000 ha in Bara-Rautahat - dam and powerhouse re-bidding after the contractor was terminated.",
    "updated": "31 Dec 2026",
    "spent": "16.81B",
    "target": "FY 2089/90 (NPC estimate)",
    "source": "Sunkoshi-Marin project office / DWRI (existing progress); parliamentary committee direction reported by Ratopati and Himal Press",
    "sourceUrl": "https://english.ratopati.com/story/92495/parliamentary-committee-directs-to-resume-sunkoshi-marin-diversion-contract-within-a-month",
    "image": "/images/projects/sunkoshi-marin-diversion-multipurpose-project-01.webp",
    "management": {
      "agency": "Department of Water Resources and Irrigation - Sunkoshi-Marin project office",
      "note": "A Department of Irrigation project office runs the diversion dam, tunnel and Sarlahi canal works; the dam-package retender was abruptly cancelled in Nov 2026 just before financial-bid opening."
    },
    "contractors": [
      {
        "name": "Sinohydro Corporation / China International Water & Electric Corp (CWE) / Anneng RCC JV",
        "packages": "Dam + powerhouse + hydromechanical contract - RETENDER CANCELLED",
        "origin": "China",
        "note": "All three passed technical evaluation on 13 October 2026 on a ~रु 18B revised estimate, but DWRI abruptly cancelled the tender just before financial bids were due to open in early November 2026. No headworks contract exists."
      },
      {
        "name": "Patel-Raman JV",
        "packages": "Previous dam-package contractor - TERMINATED",
        "origin": "India-Nepal joint venture",
        "note": "रु 14.08B contract managed just ~10-11% physical work at ~61% of the schedule; terminated November 2025 and the JV partner blacklisted three years (May 2026). Nepal's Supreme Court cleared seizure of रु 3.6B in securities in February 2026."
      }
    ],
    "gallery": [
      "/images/projects/sunkoshi-marin-diversion-multipurpose-project-05.webp",
      "/images/projects/sunkoshi-marin-diversion-multipurpose-project-06.webp"
    ],
    "changeLog": [
      {
        "date": "31 Dec 2026",
        "field": "Headworks tender reinitiation direction",
        "from": "DWRI cancelled the re-tender before opening financial bids",
        "to": "Parliamentary committee directs reinitiation of the tender process within one month",
        "source": "Parliamentary committee and Energy Minister, reported by Ratopati and Himal Press",
        "sourceUrl": "https://english.ratopati.com/story/92495/parliamentary-committee-directs-to-resume-sunkoshi-marin-diversion-contract-within-a-month",
        "note": "The committee directed the government to restart the tender process within one month. The Energy Minister expressed hope that a new contract could be reached within a month following procurement revisions. This was a direction and stated expectation, not evidence of a new tender issued, contract award or restarted construction. Corroboration: https://en.himalpress.com/restart-sunkoshi-marin-tender-process-within-a-month-house-panel-tells-govt/. Parliamentary meeting record: https://digital.parliament.gov.np/baithak-detail/cbf15eca-7b51-4b27-a892-2c09528c77a4 (minutes not published in the accessible record). Existing 37.81% overall progress, spending, delayed status and final target remain unchanged."
      },
      {
        "date": "13 Oct 2026",
        "field": "Dam contract / completion outlook",
        "from": "Patel-Raman JV dam contract (रु 14.08B) nominally active",
        "to": "Contract terminated and contractor blacklisted; fresh ICB through technical evaluation - financial bids open 16 Kartik 2083 (about 1 Nov 2026)",
        "source": "Sunkoshi-Marin Diversion project office, reported by New Business Age",
        "sourceUrl": "https://www.newbusinessage.com/news/50463/sinohydro--china-international-among-three-firms-qualifying-for-sunkoshi-marin-construction-contract/",
        "note": "The dam, powerhouse and hydromechanical contract was terminated in November 2025 after only ~10-11% physical progress at ~61% of the contract period; the contractor was blacklisted for three years (May 2026) and a Supreme Court ruling (Feb 2026) cleared the seizure of रु 3.6B in guarantees. The रु 10.05B, 13.3 km diversion tunnel itself was completed 19 months early and handed over in Saun 2082 but sits unused awaiting the dam. International bids reopened 8 June 2026 on a ~रु 18B revised estimate; Sinohydro, China International Water & Electric and Anneng RCC JV passed technical evaluation on 13 October 2026. The FY 2083/84 budget allocates रु 2.98B and targets completion within about four years of the new contract; NPC's 37.81% remains the overall progress figure."
      },
      {
        "date": "1 Nov 2026",
        "field": "Near-term irrigation / embankment targets",
        "from": "No FY 2026/27 Q1 service targets recorded",
        "to": "97 ha lift irrigation and 6.18 km embankments targeted by mid-Jan 2027",
        "source": "Department of Water Resources and Irrigation, reported by Urja Khabar",
        "sourceUrl": "https://urjakhabar.com/en/news/0111543538"
      },
      {
        "date": "30 Nov 2026",
        "field": "Headworks re-tender cancellation",
        "from": "Three Chinese firms cleared for financial bid opening (~1 Nov 2026)",
        "to": "DWRI cancelled the dam and powerhouse tender before financial bids opened, stalling headworks procurement again",
        "source": "Kathmandu Post / Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/88929/sunkoshi-marine-diversion-project-heading-towards-an-uncertain-future-as-a-front-for-selfish-interests",
        "note": "Senior divisional engineer Ashok Raj Gautam confirmed DWRI cancelled the tender days before financial proposals were to be opened (Kathmandu Post, 1 Nov 2026: https://kathmandupost.com/money/2026/11/01/sunkoshi-marin-contract-cancellation-defers-madhesh-irrigation-dream), and Ratopati (30 Nov 2026) reported the project remains stalled with no active dam/powerhouse contractor while tunnel finishing continues."
      }
    ],
    "updates":     [
      {
        "date": "31 Dec 2026",
        "title": "Parliament directs Sunkoshi-Marin tender process to resume within a month",
        "type": "Update",
        "text": "Following the cancelled dam and powerhouse re-tender, the parliamentary committee directed the government to reinitiate tendering within one month. This is not an award or confirmation of resumed construction; the previous project-level progress of 37.81% remains unchanged."
      },
      {
        "date": "30 Nov 2026",
        "title": "Dam and powerhouse re-tender cancelled ahead of financial bid opening",
        "type": "Alert",
        "text": "DWRI cancelled the headworks and powerhouse tender just before opening financial bids from three shortlisted Chinese firms, leaving the completed 13.3 km diversion tunnel without a dam contractor and delaying Madhesh irrigation."
      },
      {
        "date": "1 Nov 2026",
        "title": "Near-term lift irrigation and embankment targets set",
        "type": "Milestone",
        "text": "The project set targets to provide lift irrigation to 97 hectares and build 6.18 km of embankments by mid-January 2027. These are service works; the dam contract re-tender and 37.81% cumulative progress remain the major project-level constraints."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Mahakali Irrigation Project",
    "ministry": "Department of Water Resources and Irrigation",
    "location": "Kanchanpur, Sudurpashchim (Mahakali River)",
    "province": "Sudurpashchim",
    "budget": "35.03B",
    "progress": 31,
    "status": "Delayed",
    "category": "Irrigation",
    "description": "33,520 ha Kanchanpur scheme on the Mahakali - 19 years, only a quarter complete, farmers still rain-fed.",
    "updated": "8 Dec 2026",
    "spent": "10.74B",
    "target": "FY 2034/35 (Ministry action plan)",
    "source": "Ministry of Energy action plan, reported by Republica",
    "sourceUrl": "https://myrepublica.nagariknetwork.com/index.php/news/national-pride-irrigation-projects-to-be-completed-within-five-years-81-68.html",
    "image": "https://commons.wikimedia.org/wiki/Special:FilePath/MahaKaliCanal.png",
    "changeLog": [
      {
        "date": "8 Dec 2026",
        "field": "Tested canal still awaiting reliable water release",
        "from": "Previously recorded update: 5 Nov 2026",
        "to": "Tested canal still awaiting reliable water release",
        "source": "Mahakali project director Ganesh Marasini, reported by Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/national/2026/12/08/mahakali-irrigation-canals-run-dry-as-wheat-crops-need-water",
        "note": "The project director reported that a 28.8 km section of the third-phase canal had been tested; approximately half of 22 branch canals were complete. The Tanakpur water release issue remained unresolved. Existing published aggregate figures are retained."
      },
      {
        "date": "19 Aug 2026",
        "field": "Completion target",
        "from": "NPC FY 2082/83 aggregate (target FY 2087/88)",
        "to": "Ministry action plan sets completion by FY 2034/35; 31% physical / 30.68% financial; only 5,155 of 33,500 ha commanded",
        "source": "Ministry of Energy action plan, reported by Republica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/index.php/news/national-pride-irrigation-projects-to-be-completed-within-five-years-81-68.html",
        "note": "The five-judge reset pushes this project further out than any other: रु 10.74B spent of an ~रु 37B revised estimate (NPC lists रु 35.03B), with command coverage stuck at 5,155 ha against 33,500 planned. Land acquisition and uncertainty over the water volume Nepal will receive from India under the Mahakali Treaty are the named blockers; the OAG's May 2026 report also flags that phase-3 canal works (Tribhuvan Basti side canals) have not begun."
      },
      {
        "date": "5 Nov 2026",
        "field": "FY 2026/27 Q1 physical target / expenditure",
        "from": "No current-fiscal-year update recorded",
        "to": "97.2% of quarterly physical target; NPR 437M spent in the quarter",
        "source": "Department of Water Resources and Irrigation, reported by Nepal News",
        "sourceUrl": "https://english.nepalnews.com/s/nation/irrigation-projects-spend-rs-2-39-billion-in-first-quarter-achieve-strong-physical-progress/",
        "note": "Quarterly target attainment and quarterly spending are not cumulative completion or lifetime expenditure; headline cumulative progress remains 31%."
      }
    ],
    "updates": [
      {
        "date": "8 Dec 2026",
        "title": "Tested canal still awaiting reliable water release",
        "type": "Alert",
        "text": "The project director reported that a 28.8 km section of the third-phase canal had been tested; approximately half of 22 branch canals were complete. The Tanakpur water release issue remained unresolved."
      },
      {
        "date": "5 Nov 2026",
        "title": "Reached 97.2% of first-quarter physical target",
        "type": "Update",
        "text": "The Department of Water Resources and Irrigation reported Mahakali reached 97.2% of its FY 2026/27 Q1 physical target and spent NPR 437 million. This quarterly result does not change the 31% cumulative progress reported in the ministry action plan."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "President Chure-Terai Madhesh Conservation Area",
    "ministry": "Ministry of Agriculture, Forest and Environment",
    "location": "Chure-Siwalik range (national)",
    "province": "National",
    "budget": "249.7B",
    "progress": 6.7,
    "status": "Delayed",
    "category": "Conservation",
    "description": "Country-length Chure hills ecosystem shield - afforestation, bio-engineering and watershed protection.",
    "updated": "26 Dec 2026",
    "spent": "16.43B",
    "target": "FY 2093/94 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "changeLog": [
      {
        "date": "26 Dec 2026",
        "field": "Conservation programme designation under scrutiny",
        "from": "Previously recorded update: 30 Nov 2026",
        "to": "Conservation programme designation under scrutiny",
        "source": "National Planning Commission member Arjun Jung Thapa, Gorkhapatra interview",
        "sourceUrl": "https://gorkhapatraonline.com/index.php/news/233996",
        "note": "An NPC member discussed national-pride portfolio review, including long-running conservation programmes. No completed administrative removal or new cumulative progress figure was reported. Existing published aggregate figures are retained."
      },
      {
        "date": "11 Sep 2026",
        "field": "Conservation programme outlook",
        "from": "NPC FY 2082/83 aggregate only",
        "to": "Experts say the current government, like earlier ones, has produced no concrete Chure protection plan; biodiversity and settlement pressure mounting",
        "source": "Chure master-plan co-author Dr Binod Bhatt and others, reported by myRepublica",
        "sourceUrl": "https://www.myrepublica.nagariknetwork.com/index.php/news/government-shows-little-interest-in-chure-conservation-94-12.html",
        "note": "Context: three years ago the federal programme (points 41 and 62) pushed to extract and export Chure riverbed stone, gravel and sand - a draw that drew strong opposition, and reports through September 2026 (Madhesh degradation, Kanchanpur water crisis, contested boundary lines in the belt) say little has changed. An earlier February 2025 move to dissolve the President Chure Terai-Madhesh Conservation Development Committee into the Forest Ministry had already been labeled a 'conspiracy to destroy the Chure' by its defenders. The NPC rupee total is the programme's own report; the conservation record itself has no newer audited figure."
      },
      {
        "date": "30 Nov 2026",
        "field": "Governance / implementing body",
        "from": "Autonomous President Chure-Terai Madhesh Conservation Development Committee/Board (formed Jun 2014)",
        "to": "Autonomous committee dissolved by Nepal Gazette notice (decision dated 3 Nov 2026); conservation duties moved under Ministry's Department of Chure and Sensitive Watershed Conservation",
        "source": "Nepal Gazette / Ministry of Agriculture, Forests and Environment, reported by OnlineKhabar & Ratopati via Niguro",
        "sourceUrl": "https://www.niguro.com/news/chure-tarai-madhesh-conservation-board-dissolved",
        "note": "Following a 3 Nov 2026 (Kartik 17, 2083) Cabinet decision under Section 8 of the Development Board Act, 2013 BS, the gazette notice dissolved the 12-year-old autonomous board after >रु 16.42B spent. Ministry officials said work shifts to the Department of Chure and Sensitive Watershed Conservation, though the gazette notice did not detail staff, asset or programme handover."
      }
    ],
    "updates": [
      {
        "date": "26 Dec 2026",
        "title": "Conservation programme designation under scrutiny",
        "type": "News",
        "text": "An NPC member discussed national-pride portfolio review, including long-running conservation programmes. No completed administrative removal or new cumulative progress figure was reported."
      },
      {
        "date": "30 Nov 2026",
        "title": "Autonomous Chure conservation committee formally dissolved via Gazette",
        "type": "Alert",
        "text": "A Nepal Gazette notice confirmed the Cabinet's 3 Nov 2026 decision to dissolve the autonomous President Chure-Terai Madhesh Conservation Development Committee, shifting oversight to the ministry's Department of Chure and Sensitive Watershed Conservation without detailing staff or asset handover."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Gautam Buddha International Cricket Stadium",
    "ministry": "Ministry of Education and Sports / Bharatpur Metro",
    "location": "Bharatpur, Chitwan (Bagmati)",
    "province": "Bagmati",
    "budget": "862.48M (contract after variation)",
    "budgetNote": "Contract signed with Himalayan Kalinchowk-BBR JV in July 2024 at रु 785.091M; varied contract value increased to रु 862.484M (reported 11 Dec 2026). Bharatpur Metro has separately sought रु 889.9M from the federal government for additional floodlight/seating and finishing infrastructure - preliminary estimates pending a DPR, not yet sanctioned.",
    "progress": 73,
    "status": "At risk",
    "category": "Sports",
    "description": "15,000-seat stadium for Nepal’s national team - from the Dhurmus Suntali rescue to a federal-province-city joint venture.",
    "updated": "29 Dec 2026",
    "spent": "420M",
    "spentNote": "Government funding confirmed by August 2026: रु 230M from Bagmati Province, रु 150M federal and रु 40M paid by Bharatpur Metro. The contractor separately reports ~45% financial progress (~रु 350M against the contract) - billing and disbursement are counted differently.",
    "target": "11 Jan 2027 (current contract expiry; extension unapproved)",
    "source": "Bharatpur Metro senior divisional engineer Santosh Acharya, reported by OnlineKhabar",
    "sourceUrl": "https://english.onlinekhabar.com/extension-complete-gautam-buddha-international-cricket-stadium.html",
    "image": "/images/projects/gautam-buddha-international-cricket-stadium-01.webp",
    "gallery": [
      "/images/projects/gautam-buddha-international-cricket-stadium-01.webp",
      "/images/projects/gautam-buddha-international-cricket-stadium-02.webp"
    ],
    "management": {
      "agency": "Bharatpur Metropolitan City (joint venture with Bagmati Province and the federal government)",
      "note": "Born from the Dhurmus Suntali initiative and handed to the metro; province and federal grants pay the contractor through the metro."
    },
    "contractors": [
      {
        "name": "Himalayan Kalinchowk-BBR JV",
        "packages": "Full EPC (रु 750.5M-785.1M as reported across sources)",
        "origin": "Nepal joint venture",
        "note": "Contract signed July 2024. The JV's site engineer (Dharmendra Gupta) quoted ~45% billing progress in Aug 2026 and up to three extra months; no verified website exists for the JV."
      }
    ],
    "changeLog": [
      {
        "date": "29 Dec 2026",
        "field": "Current contract physical progress / expiry and extension request",
        "from": "72% physical progress (23 Dec 2026); January contract expiry",
        "to": "73% physical progress under the current contract; 11 Jan 2027 expiry (Poush 27); municipal engineer expects completion by mid-July 2027",
        "source": "Bharatpur Metro senior divisional engineer and contractor, reported by OnlineKhabar",
        "sourceUrl": "https://english.onlinekhabar.com/extension-complete-gautam-buddha-international-cricket-stadium.html",
        "note": "The contractor formally sought a 24-month extension; the municipality said it was unwilling to extend beyond six months. The engineer expects the current contract works to finish by mid-July 2027, not an approved revised deadline. The 73% applies to the current first-phase contract, not future separately funded finishing works including floodlights. DUDBC's stated intention to start floodlight works within the current fiscal year was reported separately on 30 December (https://english.onlinekhabar.com/floodlights-gautam-buddha-cricket-stadium.html) and corroborated on 31 December (https://thehimalayantimes.com/sports/gautam-buddha-cricket-stadium-to-get-floodlights-work-to-begin-this-fiscal-year); it is not evidence of award or construction start. Existing contract value and spending are unchanged."
      },
      {
        "date": "23 Dec 2026",
        "field": "Physical progress / pitch preparation",
        "from": "69% municipal measurement (11 Dec); about 70% contractor estimate (21 Dec)",
        "to": "72% physical progress reported by Bharatpur Metro; pitch soil testing and drainage underway",
        "source": "Bharatpur Metro senior divisional engineer Santosh Acharya, reported by Kantipur",
        "sourceUrl": "https://ekantipur.com/sports/2026/12/23/work-to-plant-trees-and-build-a-pitch-at-gautam-buddha-stadium-from-magh-04-56.html",
        "note": "Bharatpur Metro senior divisional engineer Santosh Acharya reported 72% physical progress. Soil samples for the seven planned pitches were sent for laboratory tests; field drainage works were underway. The curator expected the playing field could be ready by the first week of Jestha (around mid-May 2027), conditional on timely resources. This is a field-readiness estimate, not a revised overall contract deadline; no new cumulative spending figure was reported."
      },
      {
        "date": "21 Dec 2026",
        "field": "Playing-field target now five months away",
        "from": "Previously recorded update: 11 Dec 2026",
        "to": "Playing-field target now five months away",
        "source": "Contractor and municipality officials, reported by Republica",
        "sourceUrl": "https://myrepublica.nagariknetwork.com/news/gautam-buddha-stadiums-playing-field-to-be-ready-in-five-months-76-36.html",
        "note": "Contractor's site manager estimated approximately 70% progress and projected field readiness in five months, with drainage, pitch and turf works remaining. The municipality's previous official 69% headline is retained until a comparable measurement is published. A contract extension is expected but no revised date is confirmed. Existing published aggregate figures are retained."
      },
      {
        "date": "11 Aug 2026",
        "field": "Physical progress",
        "from": "30% (Aug 2025)",
        "to": "60% physical, ~45% financial; January 2027 deadline in doubt",
        "source": "Contractor Dharmendra Gupta / Bharatpur Metro engineer Santosh Acharya, reported by Republica",
        "sourceUrl": "https://www.myrepublica.nagariknetwork.com/news/gautam-buddha-stadium-construction-faces-fresh-delays-20-41.html",
        "note": "Progress doubled year-on-year but construction stalled about five months after Bagmati Province delayed its रु 90M budget release; work restarted in June 2026 after payment cleared. Three of four parapets and the VIP tower are done; only ~20% of field work is complete. The contractor estimates up to three extra months may be needed, and the metro engineer warns रु 220M more provincial funding is required to finish."
      },
      {
        "date": "29 Nov 2026",
        "field": "Physical progress / finishing works",
        "from": "60% physical (11 Aug 2026)",
        "to": "65% physical; Jan 2027 contract deadline set to slip; minister orders floodlight, seating and furnishing tenders on 2–3 month target",
        "source": "Bharatpur Metro / Infrastructure Minister Sunil Lamsal, reported by OnlineKhabar and NPL T20 League",
        "sourceUrl": "https://english.onlinekhabar.com/gautam-buddha-stadium-slows-down.html",
        "note": "On 27 Oct 2026 Bharatpur Metro engineer Adarsh Pokhrel reported 65% progress and said the 11 Jan 2027 deadline was unlikely after provincial budget-release delays temporarily halted work. On 28 Nov 2026 Minister Sunil Lamsal inspected the site, noting the DPR for remaining works was ready and directing DUDBC cost estimates and immediate bidding for floodlights, seating and furnishing."
      },
      {
        "date": "11 Dec 2026",
        "field": "Physical progress / contract value / finishing-works funding",
        "from": "65% physical (29 Nov 2026); contract रु 785.091M",
        "to": "69% physical; contract varied to रु 862.484M; Bharatpur Metro sought रु 889.9M federal funding for floodlights, seats and finishing works",
        "source": "Bharatpur Metro acting mayor Chitrasen Adhikari and senior divisional engineer Santosh Acharya, reported by OnlineKhabar",
        "sourceUrl": "https://english.onlinekhabar.com/bharatpur-money-govt-gautam-buddha-cricket-stadium.html",
        "note": "The रु 889.9M request (through the Urban Development and Building Construction Project) breaks down as floodlights रु 600M, spectator seats रु 140M, two tower buildings रु 43.9M, boundary wall रु 40M, site management रु 50M and रु 50M to cover exposed steel reinforcement with concrete, with work hoped to start in February and floodlights from April. Engineer Santosh Acharya said the costs are preliminary estimates and a DPR will determine actual costs; three of the four spectator-stand blocks are complete and the contractor is preparing to seek an extension of the 30-month contract expiring Poush 27. The metro has allocated रु 140M in the current fiscal year. Cumulative spent field is unchanged - no newer cumulative expenditure figure was reported."
      }
    ],
    "updates": [
      {
        "date": "29 Dec 2026",
        "title": "Current stadium contract reaches 73%; extension sought",
        "type": "Update",
        "text": "Bharatpur Metro reported 73% physical progress on the current first-phase contract, expiring 11 January 2027. The contractor sought 24 additional months; the city would not extend beyond six and its engineer expects current works to finish by mid-July 2027. No extension has been approved, and the percentage does not include future floodlight and other separately funded finishing works."
      },
      {
        "date": "23 Dec 2026",
        "title": "Municipal engineer reports 72% progress; pitch preparation underway",
        "type": "Update",
        "text": "Bharatpur Metro senior divisional engineer Santosh Acharya reported 72% physical progress. Soil samples for the seven planned pitches were sent for laboratory tests; field drainage works were underway. The curator expected the playing field could be ready by the first week of Jestha (around mid-May 2027), conditional on timely resources. This is a field-readiness estimate, not a revised overall contract deadline; no new cumulative spending figure was reported."
      },
      {
        "date": "21 Dec 2026",
        "title": "Playing-field target now five months away",
        "type": "Update",
        "text": "Contractor's site manager estimated approximately 70% progress and projected field readiness in five months, with drainage, pitch and turf works remaining. The municipality's previous official 69% headline is retained until a comparable measurement is published. A contract extension is expected but no revised date is confirmed."
      },
      {
        "date": "11 Dec 2026",
        "title": "Progress reaches 69% as metro seeks रु 889.9M for finishing works",
        "type": "Update",
        "text": "Bharatpur Metro reported 69% physical progress and a varied contract value of रु 862.484M (up from रु 785.091M), and sought रु 889.9M in federal funding for floodlights, seating and other finishing infrastructure - preliminary, DPR-pending estimates. Three of four spectator blocks are complete; the contractor is preparing to seek a contract extension."
      },
      {
        "date": "29 Nov 2026",
        "title": "Minister orders floodlight and seating estimates; progress at 65%",
        "type": "Update",
        "text": "Following an Oct 27 report placing physical progress at 65% and flagging likely slippage past 11 Jan 2027, Infrastructure Minister Sunil Lamsal inspected the stadium on 28 Nov 2026 and ordered cost estimates and tendering for floodlights, seating and furnishing."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ]
  },
  {
    "name": "Mulpani Cricket Stadium",
    "ministry": "Ministry of Education and Sports",
    "location": "Mulpani, Kathmandu",
    "province": "Bagmati",
    "budget": "7.49B",
    "progress": 7,
    "status": "Delayed",
    "category": "Sports",
    "description": "National-pride cricket facility at Mulpani. NPC reported 7% cumulative physical progress and रु 192.3M spent through FY 2082/83; its completion estimate is FY 2084/85.",
    "updated": "24 Dec 2026",
    "spent": "192.3M",
    "target": "FY 2084/85 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/projects/mulpani-cricket-stadium-01.webp",
    "changeLog": [
      {
        "date": "24 Dec 2026",
        "field": "ICC confirms Upper Mulpani as 2027 tournament venue",
        "from": "Previously recorded update: FY 2082/83",
        "to": "ICC confirms Upper Mulpani as 2027 tournament venue",
        "source": "International Cricket Council, official tournament announcement",
        "sourceUrl": "https://www.icc-cricket.com/tournaments/icc-women-s-under-19-t20-world-cup-2027/news/icc-under-19-women-s-t20-world-cup-2027-launched",
        "note": "ICC announced Upper Mulpani will host matches in the 2027 Women's U19 T20 World Cup, scheduled 21 Jan–6 Feb. Venue designation does not certify completion of the wider stadium project or the lower ground. Existing published aggregate figures are retained."
      },
      {
        "date": "24 Sep 2026",
        "field": "Status / way forward",
        "from": "NPC punch-list only",
        "to": "FY 2083/84 budget orders design and investment-modality review; CAN seeks ground handover before the 2027 U19 Women's T20 World Cup",
        "source": "FY 2083/84 budget statement, reported by Kathmandu Post / Ratopati; CAN VP Roshan Singh, reported by CricNepal",
        "sourceUrl": "https://www.cricnepal.com/can-lower-mulpani-2027-world-cup",
        "note": "Almost 15 years after the project was announced (2071 BS), the FY 2083/84 budget does not fund completion - instead it instructs that the design and investment modality of the Mulpani, Girija Prasad Koirala (Morang) and Fapla (Kailali) cricket stadiums be reviewed. An earlier EIA amendment contemplated upgrading the venue from 15,000 to 21,000 seats at about रु 7B. Separately, CAN has asked the government to hand Lower Mulpani Cricket Ground (6 playing pitches, outfield incomplete) to the association before Nepal co-hosts the 2027 ICC U19 Women's T20 World Cup; NPC's 7% cumulative figure and FY 2084/85 completion estimate still stand."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "24 Dec 2026",
        "title": "ICC confirms Upper Mulpani as 2027 tournament venue",
        "type": "Milestone",
        "text": "ICC announced Upper Mulpani will host matches in the 2027 Women's U19 T20 World Cup, scheduled 21 Jan–6 Feb. Venue designation does not certify completion of the wider stadium project or the lower ground."
      }
    ]
  },
  {
    "name": "Girija Prasad Koirala Cricket Stadium",
    "ministry": "Ministry of Education and Sports",
    "location": "Baijnathpur, Morang (Koshi)",
    "province": "Koshi",
    "budget": "3.65B",
    "budgetNote": "National Planning Commission estimated total project cost.",
    "progress": 0.1,
    "status": "Delayed",
    "category": "Sports",
    "description": "Biratnagar cricket stadium. NPC reports 0.1% cumulative physical progress through FY 2082/83 and estimates completion in FY 2084/85, subject to tendering.",
    "updated": "23 Dec 2026",
    "spent": "2.1M",
    "spentNote": "FY 2082/83 expenditure only; cumulative spending has not been reported.",
    "target": "FY 2084/85 (NPC estimate)",
    "source": "National Planning Commission - National Pride progress, FY 2082/83",
    "sourceUrl": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/",
    "image": "/images/nepal-infrastructure.webp",
    "changeLog": [
      {
        "date": "23 Dec 2026",
        "field": "Minister pledges to unlock stadium land",
        "from": "Previously recorded update: FY 2082/83",
        "to": "Minister pledges to unlock stadium land",
        "source": "Infrastructure minister, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/91849/contract-termination-process-begins-after-minister-lamsals-directive",
        "note": "The minister pledged to facilitate land arrangements at Baijnathpur. No completed land acquisition, contract award or construction milestone was confirmed. Existing published aggregate figures are retained."
      },
      {
        "date": "FY 2082/83 (2025/26)",
        "field": "Expenditure for fiscal year (not cumulative)",
        "from": "Unavailable",
        "to": "रु 2.1M for FY 2082/83; cumulative total unavailable",
        "source": "Ministry of Youth and Sports annual report, reported by Bizmandu",
        "sourceUrl": "https://bizmandu.com/content/20261004194153.html",
        "note": "The report says रु 21 lakh was spent against the रु 160 million FY allocation; the tender was not invited because the budget was frozen and multi-year approval was unavailable. This is one-year spending, not lifetime cumulative expenditure."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "23 Dec 2026",
        "title": "Minister pledges to unlock stadium land",
        "type": "News",
        "text": "The minister pledged to facilitate land arrangements at Baijnathpur. No completed land acquisition, contract award or construction milestone was confirmed."
      }
    ]
  },
  {
    "name": "Tribhuvan University Cricket Ground",
    "ministry": "Ministry of Education and Sports",
    "location": "Kirtipur, Kathmandu",
    "province": "Bagmati",
    "budget": "420M (allocated)",
    "progress": 25,
    "status": "At risk",
    "category": "Sports",
    "description": "TU Ground being upgraded with floodlights and drainage for ODI status while Mulpani is stalled.",
    "updated": "24 Dec 2026",
    "spent": "Unavailable",
    "target": "Not reported",
    "source": "CAN VP Roshan Singh, reported by CricNepal",
    "sourceUrl": "https://www.cricnepal.com/can-lower-mulpani-2027-world-cup",
    "image": "/images/projects/tribhuvan-university-cricket-ground-05.webp",
    "changeLog": [
      {
        "date": "24 Dec 2026",
        "field": "ICC confirms TU as 2027 tournament venue",
        "from": "Previously recorded update: 19 Aug 2026",
        "to": "ICC confirms TU as 2027 tournament venue",
        "source": "International Cricket Council, official tournament announcement",
        "sourceUrl": "https://www.icc-cricket.com/tournaments/icc-women-s-under-19-t20-world-cup-2027/news/icc-under-19-women-s-t20-world-cup-2027-launched",
        "note": "ICC named the TU cricket ground alongside Upper Mulpani as the Nepal venues for the Women's U19 T20 World Cup (21 Jan–6 Feb 2027). Hosting designation is not a final construction certification. Existing published aggregate figures are retained."
      },
      {
        "date": "19 Aug 2026",
        "field": "Status / deadline pressure",
        "from": "FY 2082/83 budget allocations only",
        "to": "Ground works ongoing ahead of the 2027 U19 Women's T20 World Cup; no published progress %",
        "source": "CAN VP Roshan Singh, reported by CricNepal",
        "sourceUrl": "https://www.cricnepal.com/can-lower-mulpani-2027-world-cup",
        "note": "Cricket Association of Nepal is preparing TU Ground as a co-host venue for the 2027 ICC U19 Women's T20 World Cup: grass planting, outfield maintenance and practice nets are under way, but VIP stands and player accommodation need more work. The रु 400M floodlight-ODI-upgrade allocation from the FY 2082/83 budget has no publicly reported spending or completion percentage, so 25% remains the last dated figure; CAN says it lacks control of both TU Ground and the Mulpani grounds, which limits its ability to invest."
      }
    ],
    "checklist": [
      {
        "label": "Feasibility & design",
        "state": "Done",
        "date": "2021",
        "note": "Design package recorded in project documentation."
      },
      {
        "label": "Procurement / tender",
        "state": "Done",
        "date": "2022",
        "note": "Contract notice and award should be verified against PPMO records."
      },
      {
        "label": "Contract signed",
        "state": "Done",
        "date": "2022",
        "note": "Primary contract is recorded by the responsible agency."
      },
      {
        "label": "Land & environment",
        "state": "Active",
        "date": "2026",
        "note": "Current clearance status needs a newer official update."
      },
      {
        "label": "Construction",
        "state": "Blocked",
        "date": "Latest update",
        "note": "Schedule or implementation issue flagged in the latest public record."
      },
      {
        "label": "Testing & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No usable public milestone date found."
      },
      {
        "label": "Handover & operations",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Not yet evidenced in indexed sources."
      }
    ],
    "updates": [
      {
        "date": "24 Dec 2026",
        "title": "ICC confirms TU as 2027 tournament venue",
        "type": "Milestone",
        "text": "ICC named the TU cricket ground alongside Upper Mulpani as the Nepal venues for the Women's U19 T20 World Cup (21 Jan–6 Feb 2027). Hosting designation is not a final construction certification."
      }
    ]
  },
  {
    "name": "Lower Arun Hydropower (669 MW)",
    "ministry": "Investment Board Nepal / SJVN Lower Arun Power Development Company",
    "location": "Chichila/Khandbari, Sankhuwasabha; project extends into Bhojpur",
    "province": "Koshi",
    "budget": "92.68B (IBN investment approval, 2023)",
    "budgetNote": "Investment approved by the Investment Board of Nepal; distinguish from cumulative government expenditure.",
    "progress": null,
    "status": "At risk",
    "category": "Hydropower",
    "description": "National-level IBN 669 MW project in tandem with Arun III, not formally designated a National Pride Project. Developer confirmed major works packages awarded and construction underway in November 2026. Land compensation continues. No physical completion percentage reported.",
    "updated": "28 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "No cumulative expenditure figure identified. Land compensation separately reported as NPR 1.36B paid to 318 families by 7 Dec 2026.",
    "target": "Indian FY 2030/31 (SJVN commissioning target)",
    "source": "Investment Board Nepal; milestone reported by Onlinekhabar",
    "sourceUrl": "https://ibn.gov.np/uploads/documents/energy-sector-full-versionpdf-1746-815-1730779627.pdf",
    "image": "/images/projects/lower-arun-hydropower-669-mw-01.webp",
    "updates": [
      {
        "date": "28 Dec 2026",
        "title": "Construction underway reconfirmed",
        "type": "Update",
        "text": "IBN parliamentary briefing reporting states construction has begun. No new overall percentage or expenditure was reported."
      },
      {
        "date": "7 Dec 2026",
        "title": "Land compensation reported",
        "type": "Update",
        "text": "Project company reported NPR 1.36B paid to 318 families; planned total about NPR 1.40B for 338 families."
      },
      {
        "date": "23 Nov 2026",
        "title": "Developer confirms construction packages and commissioning target",
        "type": "Update",
        "text": "SJVN confirms major packages awarded and works underway, spanning Sankhuwasabha and Bhojpur, with commissioning targeted in Indian FY 2030/31."
      },
      {
        "date": "23 Nov 2026",
        "title": "Foundation stone laid",
        "type": "Milestone",
        "text": "The prime ministers of Nepal and India laid the foundation stone. Onlinekhabar reported a five-year PDA construction target and continuing land acquisition and compensation. This is a milestone; no physical progress percentage was published."
      }
    ],
    "changeLog": [
      {
        "date": "23 Nov 2026",
        "field": "Project milestone",
        "from": "Project development following PDA signed in 2023",
        "to": "Foundation stone laid; physical progress percentage remains unreported",
        "source": "Onlinekhabar",
        "sourceUrl": "https://english.onlinekhabar.com/nepal-and-india-lay-foundation-stone-for-669-mw-lower-arun-hydropower-project.html",
        "note": "The report says land acquisition and compensation are continuing. The ceremony is not evidence of construction completion."
      },
      {
        "date": "26 Nov 2026",
        "field": "Tracker classification",
        "from": "Not tracked",
        "to": "National-level Investment Board project; not a formal National Pride Project",
        "source": "Investment Board Nepal; National Planning Commission",
        "sourceUrl": "https://old.npc.gov.np/en/page/national_pride_projects",
        "note": "IBN profile: https://ibn.gov.np/uploads/documents/energy-sector-full-versionpdf-1746-815-1730779627.pdf"
      },
      {
        "date": "23 Nov 2026",
        "field": "Developer confirms construction packages and commissioning target",
        "from": "Previous evidence retained in project history",
        "to": "SJVN confirms major packages awarded and works underway, spanning Sankhuwasabha and Bhojpur, with commissioning targeted in Indian FY 2030/31.",
        "source": "SJVN official announcement",
        "sourceUrl": "https://sjvn.nic.in/en/node/11574",
        "note": "Developer stock exchange intimation: https://nsearchives.nseindia.com/corporate/SJVN_23112026192437_stock_exchange_intimation.pdf#page=2"
      },
      {
        "date": "7 Dec 2026",
        "field": "Land compensation reported",
        "from": "Previous evidence retained in project history",
        "to": "Project company reported NPR 1.36B paid to 318 families; planned total about NPR 1.40B for 338 families.",
        "source": "Project company reported by Radio Nepal",
        "sourceUrl": "https://radionepalonline.com/2026/12/07/754085.html",
        "note": "This is compensation only, not total project spending."
      },
      {
        "date": "28 Dec 2026",
        "field": "Construction underway reconfirmed",
        "from": "Previous evidence retained in project history",
        "to": "IBN parliamentary briefing reporting states construction has begun. No new overall percentage or expenditure was reported.",
        "source": "IBN briefing, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/92335/only-two-out-of-55-approved-projects-are-operational-965-percent-of-investment-is-stranded",
        "note": "The dated SJVN November statement remains authoritative for the ceremony and schedule."
      }
    ],
    "checklist": [
      {
        "label": "Project development and PDA",
        "state": "Done",
        "date": "2023",
        "note": "PDA signed in June 2023, according to project reporting."
      },
      {
        "label": "Land acquisition and compensation",
        "state": "Active",
        "date": "Nov 2026",
        "note": "Reported as continuing at the foundation-stone milestone."
      },
      {
        "label": "Construction",
        "state": "Active",
        "date": "Nov 2026",
        "note": "Main packages awarded and works underway per SJVN; no percentage published."
      },
      {
        "label": "Testing and commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No verified milestone date found."
      }
    ]
  },
  {
    "name": "Mahendra (East–West) Highway Upgrade: Kakarbhitta–Laukahi (Asian Highway 2)",
    "ministry": "Ministry of Infrastructure Development / Department of Roads",
    "location": "Kakarbhitta, Jhapa → Labipur, Sunsari (contracted 95.76 km); planned corridor continues to Laukahi",
    "province": "Koshi",
    "budget": "50.77B (design estimate)",
    "budgetNote": "The 2022 Detailed Design Report EIA gives an estimated cost of रु 50.77B. SASEC lists total financing of USD 362.47M: USD 300M from ADB and USD 62.47M from the Government of Nepal. The different currency totals reflect their source dates and conversion basis.",
    "progress": null,
    "status": "Delayed",
    "category": "Highway",
    "description": "Upgrade of Nepal’s existing Mahendra (East–West) Highway at the eastern end of Asian Highway 2. The planned Kakarbhitta–Laukahi corridor is about 120 km, but civil-work contracts currently cover 95.76 km from Kakarbhitta to Labipur. The contracted route is being widened from two lanes to a four-lane dual carriageway, with bridges, safer crossings and urban service roads. Asian Highway 2 is the regional route designation; it is not a separate road project.",
    "updated": "23 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "A reliable, current cumulative expenditure figure was not located.",
    "target": "1 Feb 2027 contract deadline; extension expected",
    "source": "Asian Development Bank project record; latest progress reported by Ratopati",
    "sourceUrl": "https://www.adb.org/projects/52097-003/main",
    "image": "/images/projects/mahendra-east-west-highway-upgrade-kakarbhitta-laukahi-asian-highway-2-01.webp",
    "management": {
      "agency": "Department of Roads, Project Directorate (ADB) — SASEC Highway Enhancement Project",
      "note": "Eastern Section Office: Damak. Western Section Office: Itahari. The work is divided into five civil-works packages covering road sections and major bridges."
    },
    "contractors": [
      {
        "name": "EVRASCON–Kalika JV",
        "packages": "Package 1 — Kakarbhitta–Sitapuri, chainage 0+000–45+000 (45 km); roadworks",
        "origin": "Azerbaijan–Nepal"
      },
      {
        "name": "CRFG–Tundi JV",
        "packages": "Package 2 — Sitapuri–Gothgaon roadworks",
        "origin": "China–Nepal"
      },
      {
        "name": "COVEC–CREGC–Tundi JV",
        "packages": "Package 3 — Gothgaon–Labipur roadworks; Packages 4 and 5 — major bridges",
        "origin": "China–Nepal"
      }
    ],
    "updates": [
      {
        "date": "23 Dec 2026",
        "title": "Minister reviews corridor design provisions",
        "type": "News",
        "text": "The minister directed attention to pedestrian crossings and the six-lane stretch around Gothgaun–Gachhiya. Instructions do not establish a separate award or new completion percentage."
      },
      {
        "date": "5 Dec 2026",
        "title": "Labipur–Sunsari Khola extension bids under evaluation",
        "type": "Update",
        "text": "DoR Project Directorate (ADB) Director Chudoraj Dhakal reported that bids for upgrading the Sunsari stretch from Labipur to the Sunsari Khola bridge (6-lane in market areas, 4-lane elsewhere) are under evaluation, targeting contract finalization within 2.5 months pending ADB concurrence."
      },
      {
        "date": "27 Jan 2026",
        "title": "About 35% progress reported",
        "type": "Update",
        "text": "The project information office reported about 35% overall construction progress after two years. At that point, contracts covered 95.76 km of the planned 120 km corridor."
      },
      {
        "date": "26 Jul 2026",
        "title": "Package progress reported",
        "type": "Update",
        "text": "Reported physical progress was 47% for Package 1, 42% for Package 2 and 19% for Package 3. The eastern section had blacktopped 16.5 km; its current contract deadline was 1 February 2027."
      },
      {
        "date": "3 Oct 2026",
        "title": "Eastern section blacktopping reaches 52%",
        "type": "Update",
        "text": "The latest located report says 52% of the eastern section had been blacktopped and bridge construction there was 31% complete. This is a section-specific paving figure, not total project completion."
      },
      {
        "date": "18 Dec 2026",
        "title": "Package 2 progress reported at 51%",
        "type": "Update",
        "text": "The Rising Nepal reported Package 2 physical progress at 51% and financial progress at 46.51%. These are package-specific figures and do not represent total corridor progress."
      }
    ],
    "changeLog": [
      {
        "date": "23 Dec 2026",
        "field": "Minister reviews corridor design provisions",
        "from": "Previously recorded update: 18 Dec 2026",
        "to": "Minister reviews corridor design provisions",
        "source": "Infrastructure minister, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/91849/contract-termination-process-begins-after-minister-lamsals-directive",
        "note": "The minister directed attention to pedestrian crossings and the six-lane stretch around Gothgaun–Gachhiya. Instructions do not establish a separate award or new completion percentage. Existing published aggregate figures are retained."
      },
      {
        "date": "2023",
        "field": "Project scope and financing",
        "from": "Two-lane East–West Highway",
        "to": "Four-lane upgrade of about 95 km within the planned 120 km Kakarbhitta–Laukahi corridor; USD 362.47M total financing",
        "source": "Asian Development Bank / SASEC",
        "sourceUrl": "https://www.sasec.asia/index.php?page=project&pid=268&url=nep-sasec-highway-enhancement-kakarbhitta-laukahi",
        "note": "ADB financing: USD 300M; Government of Nepal counterpart: USD 62.47M. The contracted 95.76 km currently reaches Labipur, short of the full planned corridor to Laukahi."
      },
      {
        "date": "2 Feb 2024",
        "field": "Construction start / contract schedule",
        "from": "Contract award",
        "to": "Construction started; current package deadline reported as 1 Feb 2027",
        "source": "Kakarbhitta–Laukahi project office, reported by Khabarhub",
        "sourceUrl": "https://english.khabarhub.com/2026/27/560481/"
      },
      {
        "date": "26 Jul 2026",
        "field": "Physical progress by road package",
        "from": "35% overall reported in Jan 2026",
        "to": "Package 1: 47%; Package 2: 42%; Package 3: 19%",
        "source": "Project progress report, reported by Khabarhub",
        "sourceUrl": "https://english.khabarhub.com/2026/26/560302/",
        "note": "The package figures are not an independently calculated whole-project completion rate."
      },
      {
        "date": "3 Oct 2026",
        "field": "Eastern-section blacktopping / bridges",
        "from": "35% reported overall in Jan 2026",
        "to": "52% of eastern section blacktopped; bridges at 31%",
        "source": "Kakarbhitta–Laukahi project chief, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/82050/kakarbhitta-laukahi-connecting-to-international-road-network",
        "note": "Paving progress for the eastern section is not comparable to the earlier whole-project physical-progress figure. No newer whole-project percentage was located."
      },
      {
        "date": "18 Dec 2026",
        "field": "Package 2 progress",
        "from": "42% physical progress reported in Jul 2026",
        "to": "51% physical progress and 46.51% financial progress reported for Package 2",
        "source": "The Rising Nepal",
        "sourceUrl": "https://epaper.gorkhapatraonline.com/pdf/5032?file=%2Fuploads%2Ffile%2F2026%2F12%2Frisingnepal%2F2026-12-18-12-10-46-trn-18dec-1.pdf",
        "note": "Package figures are not an overall progress measure for the full Kakarbhitta–Laukahi corridor."
      },
      {
        "date": "5 Dec 2026",
        "field": "Western Sunsari extension procurement",
        "from": "Contracted scope ending at Labipur (95.76 km)",
        "to": "Labipur–Sunsari Khola bridge upgrade bids under evaluation; contract targeted within 2.5 months pending ADB concurrence",
        "source": "DoR Project Directorate (ADB) Director Chudoraj Dhakal, reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/89616/kakadbhitta-laukahi-road-upgrade-target-to-finalize-contract-within-two-and-a-half-months",
        "note": "Designed as 6-lane through market centres and 4-lane elsewhere. Does not change the absence of a newer whole-project completion percentage."
      }
    ],
    "checklist": [
      {
        "label": "Package 1 — Kakarbhitta–Sitapuri",
        "state": "Active",
        "date": "Oct 2026",
        "note": "Eastern section; 52% blacktopping reported, which is not the package’s total physical progress."
      },
      {
        "label": "Package 2 — Sitapuri–Gothgaon",
        "state": "Active",
        "date": "Dec 2026",
        "note": "51% physical progress and 46.51% financial progress reported for Package 2. These are package-specific measures."
      },
      {
        "label": "Package 3 — Gothgaon–Labipur",
        "state": "Active",
        "date": "Jul 2026",
        "note": "19% physical progress reported."
      },
      {
        "label": "Major bridges — Packages 4 and 5",
        "state": "Active",
        "date": "Oct 2026",
        "note": "Eastern-section bridge works were reported at 31%; bridge construction continues across the corridor."
      },
      {
        "label": "Completion and opening",
        "state": "Blocked",
        "date": "1 Feb 2027 contract deadline",
        "note": "The contractor period is nearing its end and project officials have said an extension will be required."
      }
    ]
  },
  {
    "name": "Upper Arun Hydropower (1,063 MW)",
    "ministry": "Upper Arun Hydro-Electric Limited (NEA subsidiary) / Investment Board Nepal - PPP promotion",
    "location": "Bhotkhola Rural Municipality, Sankhuwasabha, Koshi",
    "province": "Koshi",
    "budget": "229B (summit estimate, including interest during construction)",
    "budgetNote": "Summit estimate of रु 229B (~$1.5B), of which रु 68.8B (~$451M) is equity and the remainder debt. Projected return on equity is 13.3% with government facilitation (10.1% without); equity payback is projected within 7.1 years of commercial operation.",
    "progress": null,
    "status": "At risk",
    "category": "Hydropower",
    "description": "1,063.36 MW PPP hydropower project on the Arun River being developed through Upper Arun Hydro-Electric Limited, a Nepal Electricity Authority subsidiary. With a 100-metre-high dam, an 8.4 km main tunnel and an underground powerhouse with six turbines, it is designed to generate an estimated 4,531 GWh a year and supply at least 697 MW for six peak hours a day. Showcased for PPP investment at the Dec 2026 Nepal Infrastructure Summit, where three investor groups submitted EOIs - an early promotion stage for the main plant; developer confirms access road and camp enabling works underway. Main plant construction and financial close not verified.",
    "updated": "29 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "No cumulative expenditure figure verified. Enabling road and camp works are underway; investor promotion is ongoing.",
    "target": "Commercial generation by 2033; 36-year licence (6 years construction, 30 years operation)",
    "source": "Kathmandu Post, Nepal Infrastructure Summit reporting",
    "sourceUrl": "https://kathmandupost.com/money/2026/12/10/five-groups-show-interest-in-nijgadh-airport-three-in-upper-arun-hydropower-project",
    "image": "/images/nepal-infrastructure.webp",
    "management": {
      "agency": "Upper Arun Hydro-Electric Limited (subsidiary of Nepal Electricity Authority)",
      "note": "The government is seeking promoters/developers to lead the project company and provide equity under a PPP model, plus contractors and operators for construction and operation (summit reporting, 10 Dec 2026)."
    },
    "updates": [
      {
        "date": "29 Dec 2026",
        "title": "Developer project profile reviewed: enabling works and licence",
        "type": "Update",
        "text": "Developer profile identifies Bhotkhola, a 21.19 km access road including a 2.03 km tunnel under construction and camp works. Project obtained generation licence in May 2026. No financial close or main plant construction verified."
      },
      {
        "date": "10 Dec 2026",
        "title": "Three groups submit EOIs at Infrastructure Summit",
        "type": "Update",
        "text": "Neoron Energy Network Group, Tamor Energy-River Group and Kishor Jung International Trade submitted expressions of interest for the 1,063.36 MW Upper Arun project after it was showcased at the Nepal Infrastructure Summit under a PPP model estimated at रु 229B. On 11 Dec the Post also reported China's Kaifeng Houda International Trading Company expressing interest in Upper Arun; summit-wide, officials cautioned that LOIs are not investment commitments."
      }
    ],
    "changeLog": [
      {
        "date": "10 Dec 2026",
        "field": "Tracker inclusion / investment promotion",
        "from": "Not tracked",
        "to": "Showcased at Nepal Infrastructure Summit 2026 as a PPP investment opportunity; EOIs submitted by Neoron Energy Network Group, Tamor Energy-River Group and Kishor Jung International Trade",
        "source": "Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/10/five-groups-show-interest-in-nijgadh-airport-three-in-upper-arun-hydropower-project",
        "note": "Capacity 1,063.36 MW including 2.36 MW environmental flow; gross head 508.26 m; licence 36 years (6 construction + 30 operation) with commercial generation targeted by 2033. EOI stage only - no financial close, construction or physical progress reported."
      },
      {
        "date": "11 Dec 2026",
        "field": "Investor interest",
        "from": "Three EOI groups reported 10 Dec 2026",
        "to": "China's Kaifeng Houda International Trading Company also reported to have expressed interest in Upper Arun",
        "source": "Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/11/domestic-firms-dominate-investment-pledges-at-nepal-infrastructure-summit",
        "note": "Summit-wide caution applies: 105 investors submitted LOIs for 28 of 47 showcased projects, and officials warned LOI submission should not be read as investment arriving in the country."
      },
      {
        "date": "29 Dec 2026",
        "field": "Developer project profile reviewed: enabling works and licence",
        "from": "Previous evidence retained in project history",
        "to": "Developer profile identifies Bhotkhola, a 21.19 km access road including a 2.03 km tunnel under construction and camp works. Project obtained generation licence in May 2026. No financial close or main plant construction verified.",
        "source": "Upper Arun Hydro-Electric Limited official project profile",
        "sourceUrl": "https://uahel.com.np/post/upper-arun-hydro-electric-project",
        "note": "Reviewed 29 Dec, not a dated new milestone. Licence: https://www.uahel.com.np/post/upper-arun-hydroelectric-project-obtains-generation-license; developer plan Dec 2032, summit target 2033; tender register https://uahel.com.np/tender."
      }
    ],
    "checklist": [
      {
        "label": "PPP promotion / investor EOIs",
        "state": "Active",
        "date": "Dec 2026",
        "note": "Showcased at Nepal Infrastructure Summit 2026; EOIs submitted (see updates)."
      },
      {
        "label": "Project company & financing",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Seeking promoters/developers for equity under PPP; no financial close reported."
      },
      {
        "label": "Construction",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Main plant not verified as started; access road and camp enabling works underway."
      },
      {
        "label": "Commercial operation",
        "state": "Unknown",
        "date": "2033 target",
        "note": "Summit reporting targets commercial generation by 2033."
      }
    ]
  },
  {
    "name": "Bheri HVAC 400kV Transmission Line",
    "ministry": "Investment Board Nepal (facilitation) / National Transmission Grid Company Limited - RPGCL (promoter)",
    "location": "Nalgad (Dandipipal) substation, Jajarkot → Maintada (Bheriganga) substation, Surkhet",
    "province": "Karnali",
    "budget": "25B (government estimate)",
    "budgetNote": "Government estimate of around रु 25B under a design, build, finance, operate and transfer (DBFOT) model: three years' construction and 30 years' operation before handover to the government. NRNIL/Alpha Plus interest is an initial EOI - a final investment decision depends on further procedures, detailed studies and a government agreement.",
    "progress": null,
    "status": "At risk",
    "category": "Power",
    "description": "Proposed 150-circuit-km, 400 kV double-circuit transmission line connecting the Nalgad (Dandipipal) substation in Jajarkot to the Maintada (Bheriganga) substation in Surkhet, with capacity to transmit around 2,500 MW from the Bheri river basin in Karnali Province to the national grid. Presented to private investors under a PPP model at the Dec 2026 Nepal Infrastructure Summit as a national-priority project; no construction has been reported. RPGCL publishes a distinct corridor profile (93 route-km, 2,400 MW); route-km and circuit-km are different measures.",
    "updated": "29 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "No expenditure reported; the project is at EOI stage (Dec 2026).",
    "target": "Commercial operation by 2031 (3-year construction; summit target)",
    "source": "Kathmandu Post (NRNIL/Alpha Plus EOI report)",
    "sourceUrl": "https://kathmandupost.com/money/2026/12/10/nrnil-alpha-plus-propose-investment-in-bheri-transmission-line",
    "image": "/images/nepal-infrastructure.webp",
    "management": {
      "agency": "Investment Board Nepal (facilitation); National Transmission Grid Company Limited (RPGCL) - project promoter",
      "note": "Being developed under a DBFOT PPP model with the Investment Board Nepal facilitating development and RPGCL as promoter, per summit reporting.",
      "website": "https://rpgcl.com/projects/bheri-corridor-400-kv-transmission-line-project"
    },
    "updates": [
      {
        "date": "29 Dec 2026",
        "title": "Developer corridor technical profile reviewed",
        "type": "Update",
        "text": "RPGCL profile describes 93 route-km and 2,400 MW capacity, with indicative USD 160M cost and FY 2086/87 target. The summit disclosure uses 150 circuit-km, around 2,500 MW and NPR 25B; these figures are not interchangeable."
      },
      {
        "date": "10 Dec 2026",
        "title": "NRNIL and Alpha Plus Ventures submit joint EOI",
        "type": "Update",
        "text": "NRN Infrastructure and Development Limited (NRNIL), backed by non-resident Nepalis, and Alpha Plus Ventures Limited jointly submitted an EOI to invest in and develop the Bheri 400 kV line (~रु 25B, ~2,500 MW capacity). The companies said the EOI is an initial step and a final investment decision will depend on further procedures, detailed studies and a government agreement."
      }
    ],
    "changeLog": [
      {
        "date": "10 Dec 2026",
        "field": "Tracker inclusion / investment promotion",
        "from": "Not tracked",
        "to": "Presented to private investors under PPP (DBFOT) at Nepal Infrastructure Summit 2026; joint EOI by NRNIL and Alpha Plus Ventures",
        "source": "Kathmandu Post",
        "sourceUrl": "https://kathmandupost.com/money/2026/12/10/nrnil-alpha-plus-propose-investment-in-bheri-transmission-line",
        "note": "Designed to evacuate around 2,000 MW from projects including Jagdulla, Bheri-1, Upper Bheri and the Nalgad reservoir-based hydropower project; reported economic rate of return around 22% and about 1,400 direct construction jobs. Construction is envisaged at three years with commercial operation targeted by 2031 and handover after 30 years of operation. EOI stage only - no agreement, financing or construction reported."
      },
      {
        "date": "29 Dec 2026",
        "field": "Developer corridor technical profile reviewed",
        "from": "Previous evidence retained in project history",
        "to": "RPGCL profile describes 93 route-km and 2,400 MW capacity, with indicative USD 160M cost and FY 2086/87 target. The summit disclosure uses 150 circuit-km, around 2,500 MW and NPR 25B; these figures are not interchangeable.",
        "source": "RPGCL official Bheri corridor project profile",
        "sourceUrl": "https://rpgcl.com/projects/bheri-corridor-400-kv-transmission-line-project",
        "note": "Profile reviewed 29 Dec; no final investment agreement or physical progress verified. Summit budget/target retained."
      }
    ],
    "checklist": [
      {
        "label": "PPP promotion / investor EOI",
        "state": "Active",
        "date": "Dec 2026",
        "note": "Joint EOI submitted by NRNIL and Alpha Plus Ventures at the Nepal Infrastructure Summit."
      },
      {
        "label": "Studies & government agreement",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Final investment decision depends on detailed studies and an agreement with the government."
      },
      {
        "label": "Construction",
        "state": "Unknown",
        "date": "Not reported",
        "note": "Three-year construction envisaged under DBFOT; not yet started."
      },
      {
        "label": "Commercial operation & handover",
        "state": "Unknown",
        "date": "2031 target",
        "note": "Operation targeted by 2031, with handover to the government after 30 years of operation."
      }
    ]
  },
  {
    "name": "Arun-3 Hydropower (900 MW)",
    "ministry": "Investment Board Nepal / SJVN Arun-3 Power Development Company",
    "location": "Arun River, Sankhuwasabha",
    "province": "Koshi",
    "budget": "156.72B (SJVN Mar 2026 estimate, INR converted)",
    "budgetNote": "SJVN anticipated cost INR 9,794.91 crore for SAPDC, as presented March 2026; converted at NPR 1.6 per INR. Developer estimate, not a Nepal government appropriation.",
    "progress": 77.5,
    "status": "At risk",
    "category": "Hydropower",
    "description": "900 MW run-of-river project on the Arun River. IBN reporting placed generation works at 77.5% and transmission at 60% in October 2026, corroborated by the government November briefing. The tracked progress is generation only, not integrated completion. A tripartite lender Direct Agreement was signed 16 Dec 2026.",
    "updated": "28 Dec 2026",
    "spent": "110.59B (SJVN provisional to Mar 2026)",
    "target": "Feb 2028 (IBN Oct deadline); end 2028 goal reported 28 Dec",
    "source": "Investment Board Nepal, reported by The Rising Nepal",
    "sourceUrl": "https://epaper.gorkhapatraonline.com/pdf/5029?file=%2Fuploads%2Ffile%2F2026%2F12%2Frisingnepal%2F2026-12-17-12-08-53-TRN-17Dec-02.pdf",
    "image": "/images/nepal-infrastructure.webp",
    "management": {
      "agency": "Investment Board Nepal; SJVN Arun-3 Power Development Company"
    },
    "updates": [
      {
        "date": "28 Dec 2026",
        "title": "Completion goal reported at parliamentary briefing",
        "type": "Update",
        "text": "IBN parliamentary briefing reporting gave end-2028 as completion goal. The October board deadline was Feb 2028; whether formally revised was not verified."
      },
      {
        "date": "6 Nov 2026",
        "title": "Generation and transmission progress confirmed separately",
        "type": "Update",
        "text": "The OPMCM briefing reported above 77% generation progress and above 60% transmission progress; October IBN reporting gave 77.5% and 60% respectively."
      },
      {
        "date": "Mar 2026",
        "title": "Developer cost and provisional expenditure disclosed",
        "type": "Update",
        "text": "SJVN reported anticipated cost INR 9,794.91 crore and provisional expenditure INR 6,911.60 crore through March 2026."
      },
      {
        "date": "17 Dec 2026",
        "title": "Direct Agreement signed with project lenders",
        "type": "Milestone",
        "text": "Investment Board Nepal, SJVN Arun-3 Power Development Company and lenders represented by Everest Bank signed the agreement. It is intended to safeguard lenders and support project continuity."
      }
    ],
    "changeLog": [
      {
        "date": "17 Dec 2026",
        "field": "Tracker inclusion / lender agreement",
        "from": "Not listed in the local project tracker",
        "to": "Added as a 900 MW project after the tripartite Direct Agreement was signed on 16 Dec 2026",
        "source": "Investment Board Nepal, reported by The Rising Nepal",
        "sourceUrl": "https://epaper.gorkhapatraonline.com/pdf/5029?file=%2Fuploads%2Ffile%2F2026%2F12%2Frisingnepal%2F2026-12-17-12-08-53-TRN-17Dec-02.pdf",
        "note": "No progress percentage, current budget or revised completion date was provided in this source."
      },
      {
        "date": "Mar 2026",
        "field": "Developer cost and provisional expenditure disclosed",
        "from": "Previous evidence retained in project history",
        "to": "SJVN reported anticipated cost INR 9,794.91 crore and provisional expenditure INR 6,911.60 crore through March 2026.",
        "source": "SJVN investor presentation, page 27",
        "sourceUrl": "https://sjvn.nic.in/sites/default/files/2026-05/Investor%20Presentation%20Final%20-%20Mar%202026_0.pdf#page=27",
        "note": "NPR conversion uses NRB fixed INR exchange rate: https://www.nrb.org.np/contents/uploads/2026/03/Macroeconomic-Report-February-2026.pdf#page=51"
      },
      {
        "date": "6 Nov 2026",
        "field": "Generation and transmission progress confirmed separately",
        "from": "Previous evidence retained in project history",
        "to": "The OPMCM briefing reported above 77% generation progress and above 60% transmission progress; October IBN reporting gave 77.5% and 60% respectively.",
        "source": "Radio Nepal, official OPMCM briefing",
        "sourceUrl": "https://radionepalonline.com/en/2026/11/06/438450.html",
        "note": "October IBN figures: https://ekantipur.com/business/2026/10/12/en/the-deadline-for-the-under-construction-arun-3-has-been-extended-until-falgun-2084-45-38.html"
      },
      {
        "date": "28 Dec 2026",
        "field": "Completion goal reported at parliamentary briefing",
        "from": "Previous evidence retained in project history",
        "to": "IBN parliamentary briefing reporting gave end-2028 as completion goal. The October board deadline was Feb 2028; whether formally revised was not verified.",
        "source": "IBN parliamentary briefing reported by Ratopati",
        "sourceUrl": "https://english.ratopati.com/story/92335/only-two-out-of-55-approved-projects-are-operational-965-percent-of-investment-is-stranded",
        "note": "October board deadline report: https://radionepalonline.com/en/2026/10/09/437553.html"
      }
    ],
    "checklist": [
      {
        "label": "Project development agreement",
        "state": "Done",
        "date": "2014",
        "note": "Project development agreement is referenced in the latest report."
      },
      {
        "label": "Direct agreement with lenders",
        "state": "Done",
        "date": "16 Dec 2026",
        "note": "Tripartite agreement signed by IBN, SAPDC and lenders represented by Everest Bank."
      },
      {
        "label": "Construction progress",
        "state": "Active",
        "date": "Oct-Nov 2026",
        "note": "Generation 77.5%; transmission 60% reported separately, not combined."
      }
    ],
    "spentNote": "Developer-reported provisional expenditure INR 6,911.60 crore through March 2026; converted at NPR 1.6 per INR, not a current Nepal government expenditure figure."
  },
  {
    "name": "Kathmandu Valley Water Sector Reform Program (Subprogram 1)",
    "ministry": "Ministry of Infrastructure Development / Ministry of Finance",
    "location": "Kathmandu Valley",
    "province": "Bagmati",
    "budget": "US$50M loan + US$0.75M technical assistance",
    "budgetNote": "ADB approved a $50 million policy-based loan and a $750,000 technical assistance grant. This is a reform program, not a construction-cost estimate.",
    "progress": null,
    "status": "On track",
    "category": "Water",
    "description": "Policy-based program to consolidate Kathmandu Valley water and sewerage institutions, strengthen utility governance and finances, and improve service delivery. ADB approved Subprogram 1 in November 2026; the Government of Nepal signed the loan agreement on 17 Dec 2026. The program is expected to deliver service and institutional improvements through 2030. This is a sector reform program rather than a standalone construction project.",
    "updated": "17 Dec 2026",
    "spent": "Unavailable",
    "target": "Service and performance outcomes by 2030",
    "source": "Asian Development Bank; Ministry of Finance",
    "sourceUrl": "https://www.adb.org/news/adb-approves-50-million-reform-program-improve-water-supply-and-sanitation-services-kathmandu",
    "image": "/images/projects/melamchi-water-supply-phase-1-01.webp",
    "management": { "agency": "Ministry of Infrastructure Development and water supply agencies" },
    "updates": [
      { "date": "17 Dec 2026", "title": "Loan agreement signed", "type": "Milestone", "text": "The Government of Nepal and ADB signed the financing agreement for Subprogram 1. ADB's program record describes a $50 million policy-based loan and $750,000 technical assistance grant, with expected outcome improvements by 2030." }
    ],
    "changeLog": [
      { "date": "17 Dec 2026", "field": "Tracker inclusion / loan agreement", "from": "Not listed in the local project tracker", "to": "Added after the Government of Nepal and ADB signed the loan agreement; $50M policy loan and $0.75M TA grant", "source": "Ministry of Finance; financing details from ADB", "sourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Press%20release%201217_wjr0xir.pdf", "note": "ADB approval and financing details are documented at https://www.adb.org/news/adb-approves-50-million-reform-program-improve-water-supply-and-sanitation-services-kathmandu. The financing is policy-based. No physical progress percentage or works expenditure is reported." }
    ],
    "checklist": [
      { "label": "Program approval", "state": "Done", "date": "27 Nov 2026", "note": "ADB approved Subprogram 1 financing." },
      { "label": "Loan agreement", "state": "Done", "date": "17 Dec 2026", "note": "Signed by the Government of Nepal and ADB." },
      { "label": "Reform implementation and service outcomes", "state": "Active", "date": "Through 2030", "note": "Program outcomes concern institutional performance and services." }
    ]
  },
  {
    "name": "Dudhkoshi Storage Hydropower (670 MW)",
    "ministry": "Dudhkoshi Hydropower Company Limited (NEA subsidiary) / Investment Board Nepal - PPP promotion",
    "location": "Dudhkoshi River, Khotang–Okhaldhunga border",
    "province": "Koshi",
    "budget": "381.25B (summit estimate)",
    "budgetNote": "Summit estimate of रु 381.25B (reported as रु 381B in Urja Khabar) under an 80% debt / 20% equity financing structure. Proposed concessional foreign financing includes ADB ($550M), EIB ($500M), AIIB ($200M), World Bank ($200M), OPEC Fund ($100M), Saudi Fund ($100M), Clean Technology Fund ($17.5M) and EU grant ($60M), alongside $272.5M sought from domestic banks and co-investors.",
    "progress": null,
    "status": "At risk",
    "category": "Hydropower",
    "description": "670 MW reservoir-based hydropower project promoted as Nepal's first large-scale storage project at the Khotang–Okhaldhunga border, featuring a 220 m dam, a 31.5 km reservoir, a 600 MW main underground powerhouse and a 70 MW dam-toe powerhouse. Showcased for PPP co-investment at the Dec 2026 Nepal Infrastructure Summit, drawing three EOIs — an early promotion stage with no construction started.",
    "updated": "10 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "No cumulative expenditure reported; project is at financing and PPP-promotion stage.",
    "target": "Not reported in summit reporting",
    "source": "Urja Khabar / Ratopati, Nepal Infrastructure Summit 2026 reporting",
    "sourceUrl": "https://www.urjakhabar.com/en/news/1012756990",
    "image": "/images/nepal-infrastructure.webp",
    "management": {
      "agency": "Dudhkoshi Hydropower Company Limited (subsidiary of Nepal Electricity Authority)",
      "note": "Promoted under a PPP co-investment model (80% debt / 20% equity) alongside proposed ADB-led multilateral concessional financing."
    },
    "updates": [
      {
        "date": "10 Dec 2026",
        "title": "Three investor groups submit EOIs at Infrastructure Summit",
        "type": "Update",
        "text": "ICTC Group, Kishore Jung International Trade and Neuron Energy Network Group submitted expressions of interest for the 670 MW Dudhkoshi Reservoir project (estimated cost रु 381.25B) at the Nepal Infrastructure Summit 2026. EOIs are non-binding and no financial close or construction is reported."
      }
    ],
    "changeLog": [
      {
        "date": "10 Dec 2026",
        "field": "Tracker inclusion / investment promotion",
        "from": "Not tracked",
        "to": "Showcased at Nepal Infrastructure Summit 2026 under PPP co-investment; EOIs submitted by Neuron Energy Network Group, ICTC Group and Kishore Jung International Trade",
        "source": "Ratopati / Urja Khabar",
        "sourceUrl": "https://english.ratopati.com/story/90325/17-letters-of-intent-for-five-energy-projects-at-the-infrastructure-conference-the-bheri-transmission-line-has-the-most-who-is-interested-in-which",
        "note": "Proposed financing is 80% debt / 20% equity, with $272.5M sought domestically at the summit alongside proposed multilateral financing (ADB $550M, EIB $500M, AIIB $200M, World Bank $200M, OPEC Fund $100M, Saudi Fund $100M, CTF $17.5M, EU grant $60M). EOI stage only; no physical progress reported."
      }
    ],
    "checklist": [
      { "label": "PPP promotion / investor EOIs", "state": "Active", "date": "Dec 2026", "note": "Showcased at Nepal Infrastructure Summit 2026; three EOIs submitted." },
      { "label": "Multilateral & domestic financing", "state": "Unknown", "date": "Not reported", "note": "ADB-led concessional package and $272.5M domestic co-investment proposed; no financial close reported." },
      { "label": "Construction", "state": "Unknown", "date": "Not reported", "note": "No construction start or physical progress reported." },
      { "label": "Commissioning & operation", "state": "Unknown", "date": "Not reported", "note": "No commissioning target reported." }
    ]
  },
  {
    "name": "Karnali HVAC 400kV Transmission Line",
    "ministry": "Rastriya Prasaran Grid Company Limited (RPGCL) / Ministry of Energy, Water Resources & Irrigation",
    "location": "Karnali River Basin (Kalikot–Surkhet–Kailali corridor)",
    "province": "Karnali",
    "budget": "25B (RPGCL summit estimate)",
    "budgetNote": "RPGCL estimate of around रु 25B for the PPP transmission package showcased at the Nepal Infrastructure Summit 2026; EOIs are preliminary and non-binding.",
    "progress": null,
    "status": "At risk",
    "category": "Power",
    "description": "High-capacity 400 kV transmission line corridor promoted by Rastriya Prasaran Grid Company Limited (RPGCL) to evacuate hydropower from the Karnali River Basin. Showcased under a PPP model at the Dec 2026 Nepal Infrastructure Summit, where four companies submitted expressions of interest. The wider RPGCL corridor includes a 96 km Phukot-Betan-Dododhara section already under construction; its progress must not be assigned to the summit PPP package.",
    "updated": "29 Dec 2026",
    "spent": "Unavailable",
    "spentNote": "No cumulative expenditure reported for the summit PPP package.",
    "target": "Not reported in summit reporting",
    "source": "Ratopati / Urja Khabar / RPGCL",
    "sourceUrl": "https://english.ratopati.com/story/90325/17-letters-of-intent-for-five-energy-projects-at-the-infrastructure-conference-the-bheri-transmission-line-has-the-most-who-is-interested-in-which",
    "image": "/images/nepal-infrastructure.webp",
    "management": {
      "agency": "Rastriya Prasaran Grid Company Limited (RPGCL)",
      "website": "https://rpgcl.com/projects/karnali-corridor-400-kv-transmission-line-project",
      "note": "Showcased as a PPP transmission package at the Dec 2026 Nepal Infrastructure Summit."
    },
    "updates": [
      {
        "date": "29 Dec 2026",
        "title": "Developer corridor profile reviewed; distinguish active works from summit PPP package",
        "type": "Update",
        "text": "RPGCL identifies the wider 121 km Karnali corridor and construction underway on its 96 km Phukot-Betan-Dododhara section. The separate summit PPP package remains at EOI stage with no verified financial close or completion percentage."
      },
      {
        "date": "10 Dec 2026",
        "title": "Four companies submit EOIs at Infrastructure Summit",
        "type": "Update",
        "text": "Litmus Industries (strategic investor/developer), BG Group (EPC contractor), Hulas Steel Industries and Kishore Jung International Trade submitted expressions of interest for the ~रु 25B Karnali transmission line package at the Nepal Infrastructure Summit 2026."
      }
    ],
    "changeLog": [
      {
        "date": "10 Dec 2026",
        "field": "Tracker inclusion / investment promotion",
        "from": "Not tracked",
        "to": "Showcased at Nepal Infrastructure Summit 2026 (~रु 25B RPGCL estimate); four EOIs submitted",
        "source": "Urja Khabar / Ratopati",
        "sourceUrl": "https://www.urjakhabar.com/en/news/1012756990",
        "note": "EOI stage only; no financial close or construction percentage reported for this summit package."
      },
      {
        "date": "29 Dec 2026",
        "field": "Developer corridor profile reviewed; distinguish active works from summit PPP package",
        "from": "Previous evidence retained in project history",
        "to": "RPGCL identifies the wider 121 km Karnali corridor and construction underway on its 96 km Phukot-Betan-Dododhara section. The separate summit PPP package remains at EOI stage with no verified financial close or completion percentage.",
        "source": "RPGCL official Karnali corridor project profile",
        "sourceUrl": "https://rpgcl.com/projects/karnali-corridor-400-kv-transmission-line-project",
        "note": "Profile reviewed 29 Dec; wider corridor indicative cost USD 200M and target FY 2085/86 are distinct from the summit package NPR 25B estimate."
      }
    ],
    "checklist": [
      {
        "label": "PPP promotion / investor EOIs",
        "state": "Active",
        "date": "Dec 2026",
        "note": "Four EOIs submitted at the Nepal Infrastructure Summit 2026."
      },
      {
        "label": "Project agreement & financing",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No PPP agreement or financial close reported."
      },
      {
        "label": "Construction & commissioning",
        "state": "Unknown",
        "date": "Not reported",
        "note": "No construction percentage or completion target reported in summit disclosures."
      }
    ]
  }
]

export function findCompanyBySlug(slug: string): Company | undefined {
  return companies.find(c => slugify(c.name) === slug)
}

export function parseBudgetCr(budget: string): number | null {
  if (!budget || budget === 'Unavailable') return null
  if (/\+|prior|ongoing|partial|at least/i.test(budget)) return null
  // Project amounts are normalized to NPR and may use B, M, or T units.
  const m = budget.match(/([\d,.]+)\s*(B|M|T)/i)
  if (!m) return null
  const val = parseFloat(m[1].replace(/,/g, ''))
  const unit = m[2].toUpperCase()
  // Cr = 10M NPR. So B = 100 Cr, M = 0.1 Cr, T = 100000 Cr
  if (unit === 'B') return Math.round(val * 100)
  if (unit === 'M') return Math.round(val * 0.1 * 10) / 10 // keep 1 decimal for small
  if (unit === 'T') return Math.round(val * 100000)
  return null
}

export function utilizationPct(spent: string, budget: string): number | null {
  const s = parseBudgetCr(spent)
  const b = parseBudgetCr(budget)
  if (s == null || b == null || b === 0) return null
  return Math.round((s / b) * 100)
}

export const PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] as const

export function provinceFromLocation(loc: string): string | null {
  const hay = loc.toLowerCase()
  if (hay.includes('koshi')) return 'Koshi'
  if (hay.includes('madhesh') || hay.includes('bara') || hay.includes('sarlahi') || hay.includes('dhanusha')) return 'Madhesh'
  if (hay.includes('bagmati') || hay.includes('kathmandu') || hay.includes('lalitpur') || hay.includes('dhading') || hay.includes('dolakha') || hay.includes('palpa') || hay.includes('chitwan') || hay.includes('sindhuli')) return 'Bagmati'
  if (hay.includes('gandaki') || hay.includes('pokhara') || hay.includes('mustang') || hay.includes('kaski') || hay.includes('nawalparasi')) return 'Gandaki'
  if (hay.includes('lumbini') || hay.includes('rupandehi') || hay.includes('banke') || hay.includes('bardiya') || hay.includes('surkhet')) return 'Lumbini'
  if (hay.includes('karnali') || hay.includes('humla')) return 'Karnali'
  if (hay.includes('sudurpashchim') || hay.includes('doti') || hay.includes('kailali') || hay.includes('kanchanpur') || hay.includes('dadeldhura')) return 'Sudurpashchim'
  if (hay.includes('national') || hay.includes('jhap') || hay.includes('kanchanpur')) return null
  return null
}

export function findProjectBySlug(slug: string): Project | undefined {
  return projects.find(p => slugify(p.name) === slug)
}

export const sources: Source[] = [
  {
    "title": "Election Commission Result Feed (2082 federal, 2079 provincial and local)",
    "publisher": "Election Commission of Nepal",
    "date": "Election snapshots (2079, 2082 BS)",
    "type": "Official results",
    "verified": true,
    "url": "https://result.election.gov.np/"
  },
  {
    "title": "Federal Parliament Member Registry (2082 House, incl. proportional)",
    "publisher": "Federal Parliament Secretariat",
    "date": "Live registry",
    "type": "Official registry",
    "verified": true,
    "url": "https://hr.parliament.gov.np/api/v1/members?getAllMemberDownload=true"
  },
  {
    "title": "National Assembly Member Registry (current staggered terms)",
    "publisher": "National Assembly Secretariat",
    "date": "Live registry",
    "type": "Official registry",
    "verified": true,
    "url": "https://na.parliament.gov.np/api/v1/members?getAllMemberDownload=true"
  },
  {
    "title": "Federal Parliament Digital Portal (bills, members, meetings)",
    "publisher": "Federal Parliament Secretariat",
    "date": "Live (hourly cache)",
    "type": "Official portal",
    "verified": true,
    "url": "https://digital.parliament.gov.np/bills"
  },
  {
    "title": "Council of Ministers List",
    "publisher": "Office of the Prime Minister and Council of Ministers",
    "date": "Checked 9 Dec 2026",
    "type": "Official list",
    "verified": true,
    "url": "https://opmcm.gov.np/pages/ministers-pages-23/"
  },
  {
    "title": "Provincial Assembly Member Lists 2079 (proportional members)",
    "publisher": "Nepali Wikipedia, second assemblies",
    "date": "2079 BS assemblies (snapshot)",
    "type": "Published member lists",
    "verified": true,
    "url": "https://ne.wikipedia.org/wiki/प्रदेश_सभा"
  },
  {
    "title": "IBN Dispatch - West Seti survey license extension",
    "publisher": "Investment Board Nepal",
    "date": "Feb 2026",
    "type": "Official project update",
    "verified": true,
    "url": "https://giwmscdntwo.gov.np/media/pdf_upload/IBN%20Dispatch%20February%202026%20%2823%29-Final-%202082-9-27_i6xphmr.pdf"
  },
  {
    "title": "National Pride Projects - cumulative progress through FY 2082/83",
    "publisher": "National Planning Commission",
    "date": "Sep 2026",
    "type": "Official progress report",
    "verified": true,
    "url": "https://npc.gov.np/content/6836/overall-progress-statement-of-the-project-of/"
  },
  {
    "title": "World Bank Open Data - Nepal",
    "publisher": "World Bank",
    "date": "Updated Jul 2026",
    "type": "API (live)",
    "verified": true,
    "url": "https://data.worldbank.org/country/nepal"
  },
  {
    "title": "Economic Survey FY 2025/26",
    "publisher": "Ministry of Finance",
    "date": "May 2026",
    "type": "Official report",
    "verified": true,
    "url": "https://mof.gov.np/"
  },
  {
    "title": "Half-yearly budget review FY 2025/26",
    "publisher": "Ministry of Finance",
    "date": "Feb 2026",
    "type": "Progress review",
    "verified": true,
    "url": "https://mof.gov.np/"
  },
  {
    "title": "62nd Annual Report - pride projects audit",
    "publisher": "Office of the Auditor General",
    "date": "May 2025",
    "type": "Audit report",
    "verified": true,
    "url": "https://oag.gov.np/"
  },
  {
    "title": "Katmandu Journal - NPP endless list",
    "publisher": "Katmandu Journal",
    "date": "14 Jul 2026",
    "type": "Investigative",
    "verified": true,
    "url": "https://katmandujournal.com/2026/07/14/the-national-planning-commissions-endless-project-list/"
  },
  {
    "title": "Consolidated Financial Statement",
    "publisher": "Financial Comptroller General Office",
    "date": "FY 2023/24",
    "type": "Government accounts",
    "verified": true,
    "url": "https://fcgo.gov.np/"
  },
  {
    "title": "e-GP procurement notices & awards",
    "publisher": "PPMO",
    "date": "Indexed daily",
    "type": "Procurement record",
    "verified": true,
    "url": "https://bolpatra.gov.np/"
  },
  {
    "title": "Annual Progress Review 2081/82",
    "publisher": "National Planning Commission",
    "date": "Jul 2025",
    "type": "Progress update",
    "verified": true,
    "url": "https://npc.gov.np/"
  },
  {
    "title": "Quarterly macroeconomic report",
    "publisher": "Nepal Rastra Bank",
    "date": "Q4 FY 2024/25",
    "type": "Quarterly report",
    "verified": true,
    "url": "https://www.nrb.org.np/"
  },
  {
    "title": "Annual Status Review of PEs FY 2024/25",
    "publisher": "Ministry of Finance",
    "date": "May 2026",
    "type": "PE review",
    "verified": true,
    "url": "https://mof.gov.np/"
  },
  {
    "title": "NRB Foreign Exchange Rates API",
    "publisher": "Nepal Rastra Bank",
    "date": "Daily (live)",
    "type": "API (live)",
    "verified": true,
    "url": "https://www.nrb.org.np/api-docs-v1/"
  },
  {
    "title": "DataNepal - open data for Nepal",
    "publisher": "DataNepal (NSO / ECN / WDI mirrors)",
    "date": "Updated Aug 2026",
    "type": "API (live)",
    "verified": true,
    "url": "https://datanepal.org/datasets/"
  },
  {
    "title": "National Population and Housing Census 2021",
    "publisher": "National Statistics Office",
    "date": "2021 (decennial)",
    "type": "Official statistics",
    "verified": true,
    "url": "https://censusresults.nsonepal.gov.np/"
  },
  {
    "title": "PPMO e-GP tenders - OCDS open archive",
    "publisher": "Open Contracting Partnership / PPMO",
    "date": "2016-2018 (mirror)",
    "type": "API (live)",
    "verified": true,
    "url": "https://data.open-contracting.org/en/publication/36"
  },
  {
    "title": "Hydropower Portal API - districts & plants",
    "publisher": "Naxa / Niti Foundation",
    "date": "Live (daily)",
    "type": "API (live)",
    "verified": true,
    "url": "https://hydro.naxa.com.np"
  },
  {
    "title": "BIPAD Disaster-Risk API",
    "publisher": "NDRRMA",
    "date": "Live (incidents, losses, relief, DRR budgets, climate projections)",
    "type": "API (live)",
    "verified": true,
    "url": "https://bipadportal.gov.np/"
  },
  {
    "title": "DHM Weather Forecast API",
    "publisher": "Dept. of Hydrology and Meteorology",
    "date": "Twice daily (live)",
    "type": "API (live)",
    "verified": true,
    "url": "https://dhm.gov.np/"
  },
  {
    "title": "World Bank Projects API - Nepal",
    "publisher": "World Bank",
    "date": "Daily (live)",
    "type": "API (live)",
    "verified": true,
    "url": "https://projects.worldbank.org/en/projects-operations/projects-list?countrycode_exact=NP"
  },
  {
    "title": "WHO Global Health Observatory",
    "publisher": "World Health Organization",
    "date": "Annual (live API)",
    "type": "API (live)",
    "verified": true,
    "url": "https://www.who.int/data/gho"
  },
  {
    "title": "HDX - Nepal COD boundaries & population",
    "publisher": "OCHA / UNFPA via HDX (COD-AB)",
    "date": "Annual (bundled snapshot in public/geo)",
    "type": "Static GeoJSON",
    "verified": true,
    "url": "https://data.humdata.org/group/npl"
  },
  {
    "title": "UNICEF Data - Nepal",
    "publisher": "UNICEF",
    "date": "Annual (SDMX API)",
    "type": "API (live)",
    "verified": true,
    "url": "https://data.unicef.org/"
  },
  {
    "title": "USGS Earthquakes - Nepal bbox",
    "publisher": "USGS",
    "date": "Real-time (live)",
    "type": "API (live)",
    "verified": true,
    "url": "https://earthquake.usgs.gov/"
  },
  {
    "title": "Open-Meteo - district weather & AQI",
    "publisher": "Open-Meteo",
    "date": "Hourly (live)",
    "type": "API (live)",
    "verified": true,
    "url": "https://open-meteo.com/"
  },
  {
    "title": "NEPSE Market Data (yonepse mirror)",
    "publisher": "yonepse community mirror",
    "date": "Live (hourly cache)",
    "type": "Mirror (live)",
    "verified": true,
    "url": "https://github.com/Shubhamnpk/yonepse"
  },
  {
    "title": "IMF World Economic Outlook",
    "publisher": "International Monetary Fund",
    "date": "Annual forecasts (live API)",
    "type": "API (live)",
    "verified": true,
    "url": "https://www.imf.org/en/Publications/WEO"
  },
  {
    "title": "Open Data Nepal (CKAN)",
    "publisher": "Open Data Nepal",
    "date": "Live catalogue",
    "type": "API (live)",
    "verified": true,
    "url": "https://opendatanepal.com/"
  },
  {
    "title": "Project Nepal Dataset",
    "publisher": "Everest Valley (community)",
    "date": "Live snapshots",
    "type": "Dataset (live)",
    "verified": true,
    "url": "https://github.com/EverestValley/project-nepal"
  },
  {
    "title": "Wikidata and Wikipedia (places, landmarks, summaries)",
    "publisher": "Wikimedia Foundation",
    "date": "Live (places and articles)",
    "type": "API (live)",
    "verified": true,
    "url": "https://www.wikidata.org/"
  },
  {
    "title": "Gold, Silver and Fuel Prices",
    "publisher": "FENEgosida and Nepal Oil Corporation",
    "date": "Live (daily)",
    "type": "API (live)",
    "verified": true,
    "url": "https://api.fenegosida.org/"
  },
  {
    "title": "Government of Nepal Updates (national portal)",
    "publisher": "Government of Nepal",
    "date": "Live",
    "type": "API (live)",
    "verified": true,
    "url": "https://nepal.gov.np/"
  }
]


