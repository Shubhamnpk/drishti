import type { CompanyProfile } from '../types'

export const companyProfiles: Record<string, CompanyProfile> = {
  "Employees Provident Fund (Karmachari Sanchaya Kosh)": {
    "ownershipContext": "Autonomous statutory institution established under the Employees Provident Fund Act, 2019. Its relationship with the Government of Nepal is through the Ministry of Finance. It is not a shareholding company, and government ownership percentage is not applicable; fund assets include member contributions.",
    "ownershipAsOf": "2019 BS (1962), statutory basis",
    "ownershipSource": "Employees Provident Fund Act 2019; official EPF profile",
    "ownershipSourceUrl": "https://epf.org.np",
    "earnsFrom": "Invests long-term member savings and earns investment returns; it also administers provident-fund and contributory-pension schemes.",
    "earningsCaveat": "Member contributions are retirement savings held for members, not ordinary company sales revenue. No comparable company profit figure is entered in this tracker.",
    "ministry": "Ministry of Finance",
    "ministryUrl": "https://mof.gov.np",
    "websiteUrl": "https://epf.org.np",
    "nepseContext": "EPF holds a reported 10% stake in Nepal Stock Exchange itself. That makes EPF an owner of the exchange, not an actively traded NEPSE issuer. A separate EPF directory entry shows zero listed shares and zero paid-up value; the active NEPSE quote and company-financial feeds used here contain no EPF security or filings.",
    "nepseUrl": "https://www.nepalstock.com/about-us/introduction",
    "nepseDirectoryUrl": "https://www.sharesansar.com/company/EPF"
  },
  "Health Insurance Board (HIB)": {
    "ownershipContext": "Autonomous statutory board under the Health Insurance Act, 2074. It administers a public insurance fund and has no company shareholders or government equity percentage.",
    "ownershipAsOf": "2074 BS (2017), statutory basis",
    "ownershipSource": "Health Insurance Act 2074; official Health Insurance Board",
    "ownershipSourceUrl": "https://hib.gov.np/",
    "earnsFrom": "Administers the public health-insurance programme, pooling member premiums and government grants to pay for covered health services.",
    "earningsCaveat": "Premiums and grants belong to the health-insurance programme; they are not commercial sales revenue or company profit. Its public reports should be read as fund inflows, claims and expenses.",
    "ministry": "Ministry of Health and Food Safety",
    "ministryUrl": "https://mohp.gov.np",
    "websiteUrl": "https://hib.gov.np/"
  },
  "Social Security Fund (SSF)": {
    "ownershipContext": "Statutory public fund established under the Social Security Fund (Management and Operation) Rules and governed by the Contribution-Based Social Security Act, 2074. Contributors and public institutions oversee the fund; it is not a shareholding company.",
    "ownershipAsOf": "2074 BS (2017), statutory basis",
    "ownershipSource": "Contribution-Based Social Security Act 2074; official Social Security Fund",
    "ownershipSourceUrl": "https://ssf.gov.np/",
    "earnsFrom": "Collects employer and worker contributions, manages the fund’s investments, and administers contributory social-security benefit schemes.",
    "earningsCaveat": "Contributions are held to finance contributor benefits, not ordinary company sales. Fund inflows, investments, benefit payments, operating expenses and assets are more meaningful than company profit.",
    "ministry": "Social-security ministry represented on the governing board",
    "websiteUrl": "https://ssf.gov.np/"
  },
  "Nepal Stock Exchange (NEPSE)": {
    "ownershipContext": "Government-majority-owned public limited company. The NEPSE Restructuring Report 2082 lists Government of Nepal 58.66%, Rastriya Banijya Bank 11.23%, Employees Provident Fund 10%, Nepal Rastra Bank 9.50%, Prabhu Bank 5%, Laxmi Sunrise Bank 5%, and other shareholders 0.61%.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":58.66,"kind":"government"},
      {"label":"Rastriya Banijya Bank","percent":11.23,"kind":"public"},
      {"label":"Employees Provident Fund","percent":10,"kind":"public"},
      {"label":"Nepal Rastra Bank","percent":9.5,"kind":"public"},
      {"label":"Prabhu Bank","percent":5,"kind":"other"},
      {"label":"Laxmi Sunrise Bank","percent":5,"kind":"other"},
      {"label":"Other shareholders","percent":0.61,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "NEPSE Restructuring Report 2082",
    "ownershipSourceUrl": "https://giwmscdntwo.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A5%8D%E0%A4%B8%E0%A5%87%20%E0%A4%AA%E0%A5%81%E0%A4%A8%E0%A4%B0%E0%A5%8D%E0%A4%B8%E0%A4%82%E0%A4%9A%E0%A4%A8%E0%A4%BE%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%B5%E0%A5%87%E0%A4%A6%E0%A4%A8_2ditykp.pdf",
    "earnsFrom": "Earns exchange and listing fees, transaction-related charges, and fees for market services.",
    "earningsCaveat": "FY 2081/82 total income and after-tax net profit are from the NEPSE Restructuring Report 2082. Total income includes operating and investment income.",
    "ministry": "Ministry of Finance",
    "ministryUrl": "https://mof.gov.np",
    "websiteUrl": "https://www.nepalstock.com/about-us/introduction"
  },
  "CDS and Clearing Limited (CDSC)": {
    "ownershipContext": "Jointly owned by Government of Nepal (49.07%) and Nepal Stock Exchange (50.93%), identified in the Ministry ownership table footnote.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":49.07,"kind":"government"},
      {"label":"Nepal Stock Exchange","percent":50.93,"kind":"public"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Provides central depository, clearing and settlement services, including demat-account and related service fees. Mero Share is one of its investor services.",
    "earningsCaveat": "FY 2081/82 total income and net profit are from CDSC's 15th Annual Report. NPR 18.19B of transaction taxes collected for the Government is excluded from company income.",
    "ministry": "Ministry of Finance (government shareholder; sector oversight by SEBON)",
    "ministryUrl": "https://mof.gov.np",
    "websiteUrl": "https://cdsc.com.np/"
  },
  "Securities Board of Nepal (SEBON)": {
    "ownershipContext": "Autonomous public regulator established by the Government of Nepal under securities legislation. It is governed by a board that includes government-appointed members and representatives from public institutions; it is not a shareholding company.",
    "ownershipAsOf": "2063 BS (2007), statutory basis",
    "ownershipSource": "Securities Act 2063; official SEBON profile",
    "ownershipSourceUrl": "https://www.sebon.gov.np/about-sebon",
    "earnsFrom": "Funded through government grants, transaction fees from the stock exchange, securities registration fees and other regulatory fees.",
    "earningsCaveat": "SEBON is a statutory regulator, not a commercial company. Company-style revenue and net-profit comparisons do not apply.",
    "ministry": "Ministry of Finance (board representation)",
    "ministryUrl": "https://mof.gov.np",
    "websiteUrl": "https://www.sebon.gov.np/about-sebon"
  },
  "Nepal Electricity Authority": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Sells electricity to households, businesses and industry; also earns from power exports, grid services and other utility charges.",
    "ministry": "Ministry of Energy, Water Resources and Irrigation",
    "ministryUrl": "https://moewri.gov.np",
    "websiteUrl": "https://nea.org.np"
  },
  "Nepal Telecom": {
    "ownershipContext": "Audited shareholder register as of 16 July 2025; percentages rounded to two decimals.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":91.5,"kind":"government"},
      {"label":"Citizen Investment Trust","percent":0.03,"kind":"public"},
      {"label":"General public","percent":8.47,"kind":"public"}
    ],
    "ownershipAsOf": "16 July 2025 (FY 2081/82)",
    "ownershipSource": "Nepal Telecom audited annual report (p. 179)",
    "ownershipSourceUrl": "https://cms.ntc.net.np/storage/media/dhFtN6ixvsUBdst7WcBwbkuxylIXdNM0HDlPyW2W.pdf#page=179",
    "earnsFrom": "Mobile voice and data, fixed broadband, leased lines, interconnection and other telecommunications services.",
    "ministry": "Ministry of Information and Communication",
    "ministryUrl": "https://moic.gov.np",
    "websiteUrl": "https://ntc.net.np"
  },
  "Citizen Investment Trust": {
    "ownershipContext": "The FY 2081/82 annual report identifies government, Rastriya Jeewan Beema, NEPSE, other banks and financial institutions and general public as shareholders.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":23.34,"kind":"government"},
      {"label":"Rastriya Jeewan Beema Company Limited","percent":31.55,"kind":"public"},
      {"label":"Nepal Stock Exchange","percent":10,"kind":"public"},
      {"label":"Other banks and financial institutions","percent":15.11,"kind":"other"},
      {"label":"General public","percent":20,"kind":"public"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "Citizen Investment Trust 31st AGM annual report (p. 25)",
    "ownershipSourceUrl": "https://www.nlk.org.np/media/31agmreport_tvA4ucY1Tu.pdf#page=25",
    "earnsFrom": "Earns investment returns on retirement and savings funds, plus administration and service fees from its schemes.",
    "earningsCaveat": "Investment returns and contributions are different from ordinary product sales.",
    "websiteUrl": "https://cit.org.np"
  },
  "Rastriya Banijya Bank": {
    "ownershipContext": "The Ministry ownership table records 99.97% direct government ownership and 0.03% combined other public-enterprise/private-sector ownership; individual holders are not identified.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":99.97,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":0.03,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Primarily net interest from deposits and lending, plus fees, commissions and treasury investments.",
    "earningsCaveat": "Banking operating income is not directly comparable with product sales at industrial companies.",
    "websiteUrl": "https://rbb.com.np"
  },
  "Nepal Oil Corporation": {
    "ownershipContext": "The FY 2081/82 Ministry ownership table reports 100% Government of Nepal. NOC financial statements separately identify 99.46% direct government ownership and 0.54% across four other state-owned enterprises (https://noc.org.np/publicView/fileData/1532#page=24). These disclosures differ; the chart reflects the Ministry table, not a confirmed change in the direct shareholder register.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Imports and sells petroleum products and LPG through its distribution network; results depend heavily on purchase costs, regulated prices and inventory.",
    "earningsCaveat": "Large turnover is mostly the cost of petroleum products passing through the corporation, not profit.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np",
    "websiteUrl": "https://noc.org.np"
  },
  "Salt Trading Corporation": {
    "ownershipContext": "The FY 2081/82 59th annual report shareholding summary gives direct government ownership of 11.59%, Food Management and Trading Company 9.67% and the general public 78.74%. This is a government-involved enterprise, not a government-majority company.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":11.59,"kind":"government"},
      {"label":"Food Management and Trading Company","percent":9.67,"kind":"public"},
      {"label":"General public","percent":78.74,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "Salt Trading 59th annual report, AGM June 2026",
    "ownershipSourceUrl": "https://stcnepal.com/wp-content/uploads/2026/06/AAgm-Salt-2083-Jestha-for-website.pdf",
    "earnsFrom": "Trades salt, food staples, chemicals and other essential commodities, earning distribution and trading margins.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np",
    "websiteUrl": "https://stcnepal.com",
    "earningsCaveat": "The annual accounts are separate rather than consolidated. Profit is after-tax net result; cash dividend is a distribution and is not profit."
  },
  "Deposit and Credit Guarantee Fund": {
    "ownershipContext": "Government holds NPR 9B (90%); Nepal Rastra Bank holds NPR 1B (10%). Official Fund register and MoF capital-investment annex agree; Ministry summary reverses the shares, so direct register is preferred.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":90,"kind":"government"},
      {"label":"Nepal Rastra Bank","percent":10,"kind":"public"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25); current official register confirms",
    "ownershipSource": "DCGF official share ownership register; MoF 2083 Annex 6.8",
    "ownershipSourceUrl": "https://www.dcgf.gov.np/ownership/share",
    "earnsFrom": "Receives guarantee and insurance premiums from member banks and financial institutions, with additional investment income."
  },
  "Civil Aviation Authority of Nepal": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Airport, landing, parking, passenger and air-navigation charges, alongside other aviation services.",
    "ministry": "Ministry of Culture, Tourism and Civil Aviation",
    "ministryUrl": "https://motca.gov.np",
    "websiteUrl": "https://caanepal.gov.np"
  },
  "Nepal Airlines Corporation": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Passenger and cargo tickets, charter services and related airline operations.",
    "earningsCaveat": "Operating losses, debt and financing costs affect the net result.",
    "ministry": "Ministry of Culture, Tourism and Civil Aviation",
    "ministryUrl": "https://motca.gov.np",
    "websiteUrl": "https://nepalairlines.com.np"
  },
  "Nepal Water Supply Corporation": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Water supply tariffs, connection charges and related customer service fees."
  },
  "Dairy Development Corporation": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Buys raw milk from farmers, processes it into dairy products and sells those products through distribution channels.",
    "ministry": "Ministry of Agriculture, Forest and Environment",
    "ministryUrl": "https://www.moafe.gov.np",
    "websiteUrl": "https://ddc.gov.np"
  },
  "Udayapur Cement Industries": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Cement and clinker production and sales when the plant is operating.",
    "earningsCaveat": "Plant utilization, energy costs and maintenance can materially affect annual results.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Hetauda Cement Industry": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Cement production and sales when the factory is operating.",
    "earningsCaveat": "Plant utilization, energy costs and maintenance can materially affect annual results.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Nepal Metals Company": {
    "ownershipContext": "The Ministry ownership table records 71.31% direct government ownership and 28.69% combined other public-enterprise/private-sector ownership; individual holders are not identified. The separate investment annex includes advances and reports a different mix.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":71.31,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":28.69,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "No current commercial operating revenue is reported while the enterprise remains closed.",
    "earningsCaveat": "Any expenses or income while closed may be administrative or asset-related, not metal production.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Butwal Spinning Mill": {
    "ownershipContext": "Registrar share-ledger figures: 59.76% government and 40.23% combined other public-enterprise/private-sector shares. Published values sum to 99.99% due to rounding; individual holders are not identified. Investment annex uses a different basis.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":59.76,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":40.23,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "No current textile production revenue is reported while the mill remains closed.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Nepal Orind Magnesite Pvt Ltd": {
    "ownershipContext": "The Ministry ownership table records 83.33% direct government ownership and 16.67% combined other public-enterprise/private-sector ownership; individual holders are not identified. The separate investment annex includes advances and reports a different mix.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":83.33,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":16.67,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "No current commercial mining or processing revenue is reported while operations are closed.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Dhaubadi Iron Company": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Pre-operational: no commercial iron ore sales are reported yet.",
    "earningsCaveat": "Exploration and development spending may occur before the company earns sales revenue.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Krishi Samagri Company": {
    "ownershipContext": "The Ministry ownership table records 97.71% direct government ownership and 2.29% combined other public-enterprise/private-sector ownership; individual holders are not identified. The separate investment annex includes advances and reports a different mix.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":97.71,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":2.29,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Imports, procures and distributes fertilizer and agricultural inputs; revenue mainly comes from product sales and distribution."
  },
  "Agricultural Development Bank": {
    "ownershipContext": "Ordinary-share ownership: 51% government, 49% public. Government also holds separate preference capital; ordinary-share percentages exclude it. MoF 2081/82 aggregate capital table gives 64.80% government including preference capital.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":51,"kind":"government"},
      {"label":"Public shareholders","percent":49,"kind":"public"}
    ],
    "ownershipAsOf": "FY 2080/81 (2023/24); current corporate profile confirms",
    "ownershipSource": "ADBL annual report shareholder structure (p. 38)",
    "ownershipSourceUrl": "https://old.adbl.gov.np/documents/667/ADBL_Annual_Report_final_for_web_5-2-2025_compressed.pdf#page=38",
    "earnsFrom": "Primarily net interest from agricultural and commercial lending, plus fees, commissions and treasury investments.",
    "earningsCaveat": "Banking income is not directly comparable with industrial sales.",
    "websiteUrl": "https://adbl.gov.np"
  },
  "Nepal Bank Limited": {
    "ownershipContext": "Listed bank: Government of Nepal 51%, public shareholders 49%.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":51,"kind":"government"},
      {"label":"Public shareholders","percent":49,"kind":"public"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Primarily net interest from lending, plus account, payment, trade-finance and other banking fees.",
    "earningsCaveat": "Banking income is not directly comparable with industrial sales.",
    "websiteUrl": "https://nepalbank.com.np"
  },
  "Industrial District Management Limited": {
    "ownershipContext": "The Ministry ownership table records 99.69% direct government ownership and 0.31% combined other public-enterprise/private-sector ownership; individual holders are not identified.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":99.69,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":0.31,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Industrial estate lease and rent, utility/service charges and management fees from industrial districts.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Herbs Production and Processing Company": {
    "ownershipContext": "The Ministry ownership table records 97.61% direct government ownership and 2.39% combined other public-enterprise/private-sector ownership; individual holders are not identified. The separate investment annex includes advances and reports a different mix.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":97.61,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":2.39,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Cultivates, procures, processes and sells medicinal and aromatic plant products."
  },
  "Nepal Aushadhi Limited": {
    "ownershipContext": "The Ministry ownership table records 99.07% direct government ownership and 0.93% combined other public-enterprise/private-sector ownership; individual holders are not identified.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":99.07,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":0.93,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Manufactures and supplies essential medicines; revenue comes from medicine sales and public procurement contracts.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np",
    "websiteUrl": "https://nal.com.np"
  },
  "Food Management and Trading Company": {
    "ownershipContext": "The Ministry ownership table and accompanying narrative report 100% government ownership. The separate capital-investment annex includes advances and reports a different mix; it is not the shareholding denominator.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Procures, stores and sells food grains and essential goods, including through government food-security programs.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np",
    "websiteUrl": "https://nepalfoods.gov.np"
  },
  "Nepal Ban Nigam": {
    "ownershipContext": "The Ministry ownership table records 96.27% direct government ownership and 3.73% combined other public-enterprise/private-sector ownership; individual holders are not identified.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":96.27,"kind":"government"},
      {"label":"Other public enterprises / private sector","percent":3.73,"kind":"other"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Sells timber and forest products, including products obtained through government forest management and auctions.",
    "earningsCaveat": "Sales can vary with harvest, auction and forest-management approvals."
  },
  "Nepal Transport and Warehouse Management Company": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Warehouse storage, handling, transport and logistics services, including public-sector supply-chain contracts.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Gorkhapatra Corporation": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Newspaper and magazine sales, advertising, printing and publication services.",
    "ministry": "Ministry of Information and Communication",
    "ministryUrl": "https://moic.gov.np",
    "websiteUrl": "https://gorkhapatra.org.np"
  },
  "Janak Education Materials Centre": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Printing and supplying school textbooks, learning materials and other print services.",
    "ministry": "Ministry of Education and Sports",
    "ministryUrl": "https://moest.gov.np",
    "websiteUrl": "https://janakedu.org.np"
  },
  "Nepal Housing Company": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Property development, housing/land sales and related property income."
  },
  "Janakpur Cigarette Factory": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "The factory is closed, so the reported small surplus is not from active cigarette production. The Ministry review does not break out the income source; the audited account is needed before attributing it to rent, interest or another item.",
    "earningsCaveat": "A positive net result is not evidence that the factory has resumed operations.",
    "ministry": "Ministry of Industry, Commerce and Supplies",
    "ministryUrl": "https://moics.gov.np"
  },
  "Public Service Broadcasting Nepal": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Public broadcasting services can be funded by government support and earned income such as advertising, sponsorship and production services; the Ministry review does not split these sources.",
    "ministry": "Ministry of Information and Communication",
    "ministryUrl": "https://moic.gov.np",
    "websiteUrl": "https://ntv.org.np"
  },
  "Cultural Corporation": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Ticket sales, venue and event services, cultural productions and related program income."
  },
  "Nepal Purwadhar Nirman Company": {
    "ownershipContext": "The Ministry ownership table records wholly government-owned public-sector ownership.",
    "ownershipSlices": [
      {"label":"Government of Nepal","percent":100,"kind":"government"}
    ],
    "ownershipAsOf": "FY 2081/82 (2024/25)",
    "ownershipSource": "MoF Annual Status Review of Public Enterprises 2083, Table 1 (printed pp. 8–10)",
    "ownershipSourceUrl": "https://giwmscdnone.gov.np/media/pdf_upload/Yellow%20Book%202082%2083_t341hjx.pdf",
    "earnsFrom": "Construction, project implementation and infrastructure contracting services."
  }
}
