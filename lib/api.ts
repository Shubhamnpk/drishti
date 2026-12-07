import { fetchNepseData } from './nepse'
import { fetchProjectNepalDistricts, fetchProjectNepalProjects } from './project-nepal'
import { getRelevantDatasets } from './opendatanepal'

// Re-export new modules
export { fetchNepseData, fetchNepseStocks, fetchNepseMarketSummary, fetchNepseIndices, fetchNepseIndex, fetchNepseTopStocks, fetchNepseMarketStatus, fetchUpcomingIpos } from './nepse'
export { fetchProjectNepalDistricts, fetchProjectNepalProjects } from './project-nepal'
export { getRelevantDatasets, searchDatasets } from './opendatanepal'
export { getNrbUsdRate, fetchLatestForex, fetchUsdNprSeries } from './nrb'
export type { NrbForexRate, NrbForexDay } from './nrb'
export { fetchDataNepalIndicators, fetchDataNepalPlaces, fetchDataNepalProvinces, fetchDataNepalGeography, fetchDataNepalDatasets } from './datanepal'
export type { DataNepalIndicator, DataNepalPlace } from './datanepal'
export { fetchBipadIncidents, fetchBipadAlerts, fetchBipadEarthquakes, fetchBipadLosses, fetchBipadProjects, fetchBipadRainStations, fetchBipadRiverStations, fetchBipadGeo } from './bipad'
export { fetchDhmForecast, fetchDhmObservations, fetchDhmCountryForecast } from './dhm'
export { fetchWbProjectCount, fetchWbProjects, wbProjectCommitment } from './wb-projects'
export type { WbProject } from './wb-projects'
export { fetchWhoNpl, searchWhoIndicators, WHO_CODES } from './who'
export { fetchCurrentWeather, fetchCurrentPm25, fetchNepalQuakes, NEPAL_DISTRICT_CENTERS } from './meteo'

// World Bank API
const WB_BASE = 'https://api.worldbank.org/v2/country/NPL/indicator'

export type WbDataPoint = { year: string; value: number | null }

async function fetchWb(indicator: string, years = '2018:2025'): Promise<WbDataPoint[]> {
  try {
    const url = `${WB_BASE}/${indicator}?format=json&per_page=20&date=${years}`
    const res = await fetch(url, { next: { revalidate: 86400 } })
    if (!res.ok) return []
    const json = await res.json()
    const arr = json?.[1]
    if (!Array.isArray(arr)) return []
    return arr
      .filter((d: { value: number | null }) => d.value !== null)
      .map((d: { date: string; value: number }) => ({ year: d.date, value: d.value }))
      .reverse()
  } catch {
    return []
  }
}

// IMF API
const IMF_BASE = 'https://www.imf.org/external/datamapper/api/v1'

async function fetchImf(indicator: string): Promise<WbDataPoint[]> {
  try {
    const res = await fetch(`${IMF_BASE}/${indicator}/NPL`, { next: { revalidate: 86400 } })
    if (!res.ok) return []
    const json = await res.json()
    const values = json?.indicators?.[indicator]?.NPL
    if (!values) return []
    return Object.entries(values as Record<string, number>)
      .map(([year, value]) => ({ year, value }))
      .sort((a, b) => Number(a.year) - Number(b.year))
  } catch {
    return []
  }
}

export type EconomyData = {
  gdp: WbDataPoint[]
  gdpGrowth: WbDataPoint[]
  gdpPerCapita: WbDataPoint[]
  gdpPpp: WbDataPoint[]
  inflation: WbDataPoint[]
  population: WbDataPoint[]
  exports: WbDataPoint[]
  imports: WbDataPoint[]
  remittances: WbDataPoint[]
  unemployment: WbDataPoint[]
  fdi: WbDataPoint[]
  debt: WbDataPoint[]
  electricityAccess: WbDataPoint[]
  renewableEnergy: WbDataPoint[]
  lifeExpectancy: WbDataPoint[]
  infantMortality: WbDataPoint[]
  healthSpending: WbDataPoint[]
  educationSpending: WbDataPoint[]
  literacy: WbDataPoint[]
  agriculture: WbDataPoint[]
  industry: WbDataPoint[]
  services: WbDataPoint[]
  gini: WbDataPoint[]
  poverty: WbDataPoint[]
  urbanPopulation: WbDataPoint[]
  internetUsers: WbDataPoint[]
  exchangeRate: WbDataPoint[]
  investment: WbDataPoint[]
  govtRevenue: WbDataPoint[]
  tradeOpenness: WbDataPoint[]
  imfGdpGrowth: WbDataPoint[]
  imfNominalGdp: WbDataPoint[]
  imfGdpPerCapita: WbDataPoint[]
  imfGdpPpp: WbDataPoint[]
  imfPppPerCapita: WbDataPoint[]
  imfInflation: WbDataPoint[]
  imfUnemployment: WbDataPoint[]
  imfCurrentAccount: WbDataPoint[]
  imfInvestment: WbDataPoint[]
  imfGovtRevenue: WbDataPoint[]
  imfGovtExpenditure: WbDataPoint[]
  imfGovtDebt: WbDataPoint[]
  imfGrossDebt: WbDataPoint[]
  imfFiscalBalance: WbDataPoint[]
  maternalMortality: WbDataPoint[]
  primaryEnrollment: WbDataPoint[]
  mobileSubs: WbDataPoint[]
  forestArea: WbDataPoint[]
  energyUse: WbDataPoint[]
  fertility: WbDataPoint[]
}

export type EconomyCoreData = Pick<
  EconomyData,
  'gdp' | 'gdpGrowth' | 'gdpPerCapita' | 'gdpPpp' | 'inflation' | 'exports' | 'unemployment' | 'exchangeRate'
>
export type EconomyGrowthData = Pick<EconomyData, 'investment' | 'fdi' | 'educationSpending' | 'healthSpending'>
export type EconomyPricesData = Pick<EconomyData, 'imports' | 'remittances' | 'debt' | 'govtRevenue' | 'tradeOpenness'>
export type EconomyPeopleData = Pick<
  EconomyData,
  'population' | 'lifeExpectancy' | 'infantMortality' | 'maternalMortality' | 'fertility' | 'literacy'
>
export type EconomyStructureData = Pick<
  EconomyData,
  | 'agriculture'
  | 'industry'
  | 'services'
  | 'gini'
  | 'poverty'
  | 'urbanPopulation'
  | 'internetUsers'
  | 'mobileSubs'
  | 'primaryEnrollment'
  | 'electricityAccess'
  | 'renewableEnergy'
  | 'forestArea'
  | 'energyUse'
>

async function fetchWbGroup<K extends string>(
  spec: Record<K, readonly [indicator: string, years?: string]>,
): Promise<Record<K, WbDataPoint[]>> {
  const entries = Object.entries(spec) as [K, readonly [string, string?]][]
  const results = await Promise.all(entries.map(([, [code, years]]) => fetchWb(code, years)))
  const out = {} as Record<K, WbDataPoint[]>
  entries.forEach(([key], idx) => {
    out[key] = results[idx]
  })
  return out
}

export function fetchEconomyCore(): Promise<EconomyCoreData> {
  return fetchWbGroup({
    gdp: ['NY.GDP.MKTP.CD'],
    gdpGrowth: ['NY.GDP.MKTP.KD.ZG'],
    gdpPerCapita: ['NY.GDP.PCAP.CD'],
    gdpPpp: ['NY.GDP.PCAP.PP.CD'],
    inflation: ['FP.CPI.TOTL.ZG'],
    exports: ['NE.EXP.GNFS.CD'],
    unemployment: ['SL.UEM.TOTL.ZS'],
    exchangeRate: ['PA.NUS.FCRF', '2018:2026'],
  })
}

export function fetchEconomyGrowth(): Promise<EconomyGrowthData> {
  return fetchWbGroup({
    investment: ['NE.GDI.TOTL.ZS'],
    fdi: ['BX.KLT.DINV.WD.GD.ZS'],
    educationSpending: ['SE.XPD.TOTL.GD.ZS'],
    healthSpending: ['SH.XPD.CHEX.GD.ZS'],
  })
}

export function fetchEconomyPrices(): Promise<EconomyPricesData> {
  return fetchWbGroup({
    imports: ['NE.IMP.GNFS.CD'],
    remittances: ['BX.TRF.PWKR.CD.DT'],
    debt: ['GC.DOD.TOTL.GD.ZS', '2018:2025'],
    govtRevenue: ['GC.REV.XGRT.GD.ZS'],
    tradeOpenness: ['NE.TRD.GNFS.ZS'],
  })
}

export function fetchEconomyPeople(): Promise<EconomyPeopleData> {
  return fetchWbGroup({
    population: ['SP.POP.TOTL', '2020:2025'],
    lifeExpectancy: ['SP.DYN.LE00.IN'],
    infantMortality: ['SP.DYN.IMRT.IN'],
    maternalMortality: ['SH.STA.MMRT', '2010:2025'],
    fertility: ['SP.DYN.TFRT.IN'],
    literacy: ['SE.ADT.LITR.ZS', '2015:2025'],
  })
}

export function fetchEconomyStructure(): Promise<EconomyStructureData> {
  return fetchWbGroup({
    agriculture: ['NV.AGR.TOTL.ZS'],
    industry: ['NV.IND.TOTL.ZS'],
    services: ['NV.SRV.TOTL.ZS'],
    gini: ['SI.POV.GINI', '2010:2025'],
    poverty: ['SI.POV.DDAY', '2010:2025'],
    urbanPopulation: ['SP.URB.TOTL.IN.ZS'],
    internetUsers: ['IT.NET.USER.ZS', '2015:2025'],
    mobileSubs: ['IT.CEL.SETS.P2', '2015:2025'],
    primaryEnrollment: ['SE.PRM.ENRR', '2015:2025'],
    electricityAccess: ['EG.ELC.ACCS.ZS', '2020:2025'],
    renewableEnergy: ['EG.FEC.RNEW.ZS', '2018:2025'],
    forestArea: ['AG.LND.FRST.ZS', '2015:2025'],
    energyUse: ['EG.USE.PCAP.KG.OE', '2010:2025'],
  })
}

export async function fetchEconomyData(): Promise<EconomyData> {
  const [
    core,
    growth,
    prices,
    people,
    structure,
    imfGdpGrowth, imfInflation, imfUnemployment, imfCurrentAccount,
    imfGovtDebt, imfFiscalBalance,
  ] = await Promise.all([
    fetchEconomyCore(),
    fetchEconomyGrowth(),
    fetchEconomyPrices(),
    fetchEconomyPeople(),
    fetchEconomyStructure(),
    fetchImf('NGDP_RPCH'),
    fetchImf('PCPIPCH'),
    fetchImf('LUR'),
    fetchImf('BCA_NGDPD'),
    fetchImf('GGXWDN_NGDP'),
    fetchImf('GGXCNL_NGDP'),
  ])
  return {
    ...core,
    ...growth,
    ...prices,
    ...people,
    ...structure,
    imfGdpGrowth, imfInflation, imfUnemployment, imfCurrentAccount,
    imfGovtDebt, imfFiscalBalance,
    // Filled by /api/imf (DBnomics WEO fallback); empty until the client merges.
    imfNominalGdp: [], imfGdpPerCapita: [], imfGdpPpp: [], imfPppPerCapita: [],
    imfInvestment: [], imfGovtRevenue: [], imfGovtExpenditure: [], imfGrossDebt: [],
  }
}

export const NPR_FALLBACK = 133.5
export const INR_TO_NPR = 1.6
// kept for backward compat - use getLiveNprRate() for live value
export const NPR_RATE = NPR_FALLBACK

let cachedNprRate: number | null = null

/** Free GitHub-hosted currency API (fawazahmed0/currency-api via jsDelivr).
 *  No key, CDN-cached. Uses INR*1.6 peg if NPR not present (peg holds: 95.27*1.6≈152.44 vs direct 152.51). */
export async function getLiveNprRate(): Promise<number> {
  if (cachedNprRate) return cachedNprRate
  // 1) authoritative: Nepal Rastra Bank official FOREX API
  try {
    const { getNrbUsdRate } = await import('./nrb')
    const nrb = await getNrbUsdRate()
    if (typeof nrb === 'number' && nrb > 0) {
      cachedNprRate = nrb
      return nrb
    }
  } catch {}
  try {
    const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', {
      next: { revalidate: 86400 },
    })
    if (res.ok) {
      const data = await res.json()
      const direct = data?.usd?.npr
      if (typeof direct === 'number' && direct > 0) {
        cachedNprRate = direct
        return direct
      }
      const inr = data?.usd?.inr
      if (typeof inr === 'number' && inr > 0) {
        cachedNprRate = inr * INR_TO_NPR
        return cachedNprRate
      }
    }
  } catch {}
  // fallback to World Bank PA.NUS.FCRF
  try {
    const wb = await fetchWb('PA.NUS.FCRF', '2023:2026')
    const latest = wb[wb.length - 1]?.value
    if (typeof latest === 'number' && latest > 0) {
      cachedNprRate = latest
      return latest
    }
  } catch {}
  return NPR_FALLBACK
}

export function pctChange(curr: number, prev: number): number {
  return prev ? ((curr - prev) / prev) * 100 : 0
}
