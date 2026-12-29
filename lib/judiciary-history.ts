
export type JudiciaryHistoryRow = {
  id: 'supreme' | 'high' | 'district'
  label: string
  opening: number
  filed: number
  disposed: number
  pending: number
  publishedDisposalShare: number
  sourcePage: number
}
export type JudiciaryHistoryYear = {
  bs: string
  ad: string
  sourceUrl: string
  reportPage: number
  reportPages: [number, number]
  rows: JudiciaryHistoryRow[]
  note?: string
}
// Cases and writs totals only, from original annual report summary tables 1.1–1.3.
// Values are transcribed as published; annual reports may revise opening balances.
export const JUDICIARY_HISTORY: JudiciaryHistoryYear[] = [
  {
    bs: '2077/78', ad: '2020/21', sourceUrl: 'https://supremecourt.gov.np/web/assets/downloads/annual/An7778.pdf#page=10', reportPage: 10, reportPages: [10, 11],
    rows: [
      { id: 'supreme', label: 'Supreme Court', opening: 24154, filed: 7319, disposed: 4372, pending: 27101, publishedDisposalShare: 13.89, sourcePage: 10 },
      { id: 'high', label: 'High Courts', opening: 19275, filed: 23548, disposed: 20817, pending: 22006, publishedDisposalShare: 48.61, sourcePage: 10 },
      { id: 'district', label: 'District Courts', opening: 75817, filed: 89819, disposed: 74849, pending: 90787, publishedDisposalShare: 45.19, sourcePage: 11 },
    ],
  },

  {
    bs: '2078/79', ad: '2021/22', sourceUrl: 'https://supremecourt.gov.np/web/assets/downloads/annual/%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%95%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%B5%E0%A5%87%E0%A4%A6%E0%A4%A8%20%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AE%E0%A5%A4%E0%A5%A6%E0%A5%AD%E0%A5%AF...pdf#page=12', reportPage: 12, reportPages: [12, 13],
    rows: [
      { id: 'supreme', label: 'Supreme Court', opening: 27101, filed: 8904, disposed: 6351, pending: 29654, publishedDisposalShare: 17.64, sourcePage: 12 },
      { id: 'high', label: 'High Courts', opening: 22006, filed: 31739, disposed: 27891, pending: 25854, publishedDisposalShare: 51.90, sourcePage: 12 },
      { id: 'district', label: 'District Courts', opening: 90787, filed: 124030, disposed: 112448, pending: 102369, publishedDisposalShare: 52.35, sourcePage: 13 },
    ],
  },
  {
    bs: '2079/80', ad: '2022/23', sourceUrl: 'https://supremecourt.gov.np/web/assets/downloads/annual/%E0%A4%B8%E0%A4%B0%E0%A5%8D%E0%A4%B5%E0%A5%8B%E0%A4%9A%E0%A5%8D%E0%A4%9A-%E0%A4%85%E0%A4%A6%E0%A4%BE%E0%A4%B2%E0%A4%A4-%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%95-%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%B5%E0%A5%87%E0%A4%A6%E0%A4%A8-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AF-%E0%A5%A6%E0%A5%AE%E0%A5%A6%20.pdf#page=13', reportPage: 13, reportPages: [13, 14],
    note: 'Supreme Court closing balance is 27,860; the next report gives opening balance 28,155 (+295). Both values are retained as printed.',
    rows: [
      { id: 'supreme', label: 'Supreme Court', opening: 29654, filed: 9279, disposed: 11073, pending: 27860, publishedDisposalShare: 28.44, sourcePage: 13 },
      { id: 'high', label: 'High Courts', opening: 25854, filed: 37000, disposed: 38868, pending: 23986, publishedDisposalShare: 61.84, sourcePage: 13 },
      { id: 'district', label: 'District Courts', opening: 102369, filed: 132468, disposed: 130407, pending: 104430, publishedDisposalShare: 55.53, sourcePage: 14 },
    ],
  },
  {
    bs: '2080/81', ad: '2023/24', sourceUrl: 'https://supremecourt.gov.np/web/assets/downloads/annual/%E0%A4%B8%E0%A4%B0%E0%A5%8D%E0%A4%B5%E0%A5%8B%E0%A4%9A%E0%A5%8D%E0%A4%9A%20%E0%A4%85%E0%A4%A6%E0%A4%BE%E0%A4%B2%E0%A4%A4%E0%A4%95%E0%A5%8B%20%E0%A4%B5%E0%A4%BE%E0%A4%B0%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%95%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%B5%E0%A5%87%E0%A4%A6%E0%A4%A8%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A6%E0%A5%A4%E0%A5%A6%E0%A5%AE%E0%A5%A7.pdf#page=17', reportPage: 17, reportPages: [17, 18],
    rows: [
      { id: 'supreme', label: 'Supreme Court', opening: 28155, filed: 11641, disposed: 14315, pending: 25481, publishedDisposalShare: 35.97, sourcePage: 17 },
      { id: 'high', label: 'High Courts', opening: 23986, filed: 41544, disposed: 41201, pending: 24329, publishedDisposalShare: 62.87, sourcePage: 17 },
      { id: 'district', label: 'District Courts', opening: 104430, filed: 154094, disposed: 148761, pending: 109763, publishedDisposalShare: 57.54, sourcePage: 18 },
    ],
  },
]
