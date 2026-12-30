import { NextResponse } from 'next/server'
import { cdnCache } from '@/lib/cache'
import { searchDatasets } from '@/lib/opendatanepal'
import { fetchNepseStocks } from '@/lib/nepse'
import { formatNpr } from '@/lib/currency'
import { searchGovernmentAgencies } from '@/lib/government-agencies'
import { ALL_LEADERS, PARTY_GROUPS, type Leader } from '@/lib/leadership'
import { BRANCH_LABEL, ORG_NODES, TIER_LABEL } from '@/lib/organogram'
import { getAllPosts } from '@/lib/blog'
import { localizeDigits } from '@/lib/i18n'
import {
  expandQuerySynonyms,
  normalizeSearchText,
  prepareSearchFields,
  createSearchRanker,
  type PreparedSearchField,
} from '@/lib/search-ranking'

// GET only, cacheable: results are per-query-key, so the CDN stores one entry
// per `?q=`. Local indexes are lazily pre-normalized once per server process
// so repeated searches stay in the low milliseconds even under load.

type SearchHit = {
  id: string
  kind: 'stock' | 'dataset' | 'agency' | 'party' | 'leader' | 'blog'
  label: string
  sub: string
  labelNe?: string
  subNe?: string
  href: string
  terms?: string
  external?: boolean
  stock?: { price: string; change: string; turnover: string; positive: boolean }
}

type IndexedHit = {
  hit: SearchHit
  fields: PreparedSearchField[]
  boost: number
  tieBreak: string
}

const LEADER_TIER_BOOST: Record<Leader['tier'], number> = {
  federal: 40,
  national: 35,
  provincial: 20,
  local: 0,
}

const UPSTREAM_TIMEOUT_MS = 2500

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<{ value: T; ok: boolean }> {
  return new Promise(resolve => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      resolve({ value: fallback, ok: false })
    }, ms)
    promise
      .then(value => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve({ value, ok: true })
      })
      .catch(() => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve({ value: fallback, ok: false })
      })
  })
}

let cachedParties: IndexedHit[] | null = null
let cachedLeaders: IndexedHit[] | null = null
let cachedOrgNodes: IndexedHit[] | null = null
let cachedBlog: IndexedHit[] | null = null

function getPartyIndex(): IndexedHit[] {
  if (cachedParties) return cachedParties
  cachedParties = PARTY_GROUPS.map(group => {
    const labelText = group.nameEn && group.nameEn !== group.label ? `${group.label} · ${group.nameEn}` : group.label
    const sub = `${group.nameEn && group.nameEn !== group.label ? `${group.nameEn} · ` : ''}${group.count.toLocaleString()} elected ${group.count === 1 ? 'member' : 'members'}`
    const terms = `${group.nameEn ?? ''} ${group.nameNe ?? ''} ${group.slug.replace(/-/g, ' ')} party political`
    return {
      hit: {
        id: `party:${group.slug}`,
        kind: 'party',
        label: group.label,
        labelNe: group.nameNe ?? undefined,
        sub,
        subNe: `${localizeDigits(group.count, 'ne')} निर्वाचित सदस्य`,
        href: `/parties/${encodeURIComponent(group.slug)}`,
        terms,
      },
      fields: prepareSearchFields([
        { text: labelText, weight: 1.4 },
        ...(group.nameNe ? [{ text: group.nameNe, weight: 1.4 }] : []),
        { text: terms, weight: 0.7 },
      ]),
      boost: Math.min(25, Math.round(Math.log10(group.count + 1) * 6)),
      tieBreak: String(1_000_000 - group.count).padStart(7, '0'),
    }
  })
  return cachedParties
}

function getLeaderIndex(): IndexedHit[] {
  if (cachedLeaders) return cachedLeaders
  cachedLeaders = ALL_LEADERS.map(leader => {
    const name = leader.nameEn || leader.name
    const primary = leader.nameEn ? `${leader.nameEn} ${leader.name}` : leader.name
    const subParts = [leader.office]
    if (leader.area) subParts.push(leader.area)
    else if (leader.district) subParts.push(leader.district)
    if (leader.partyEn) subParts.push(leader.partyEn)
    else if (leader.party) subParts.push(leader.party)
    const meta = [leader.office, leader.area, leader.district, leader.province, leader.partyEn, leader.party, leader.symbolEn]
      .filter(Boolean)
      .join(' ')
    const terms = `${name} ${leader.name} ${meta} leader mp mayor`
    return {
      hit: {
        id: `leader:${leader.id}`,
        kind: 'leader',
        label: leader.nameEn ? `${leader.nameEn} (${leader.name})` : leader.name,
        labelNe: leader.name,
        sub: subParts.join(' · '),
        href: `/leadership/${encodeURIComponent(leader.id)}`,
        terms,
      },
      fields: prepareSearchFields([
        { text: primary, weight: 1.3 },
        { text: leader.name, weight: 1.3 },
        { text: meta, weight: 0.45 },
      ]),
      boost: LEADER_TIER_BOOST[leader.tier] ?? 0,
      tieBreak: name,
    }
  })
  return cachedLeaders
}

function getOrgNodeIndex(): IndexedHit[] {
  if (cachedOrgNodes) return cachedOrgNodes
  cachedOrgNodes = Object.values(ORG_NODES).map(node => {
    const branch = BRANCH_LABEL[node.branch] ?? node.branch
    const tier = TIER_LABEL[node.tier] ?? node.tier
    const holderNames = (node.holders ?? []).map(h => h.name).join(' ')
    const terms = `${node.titleNe ?? ''} ${node.romanNe ?? ''} ${node.summary} ${branch} ${tier} ${node.article ?? ''} ${holderNames} organogram hierarchy structure org chart`
    return {
      hit: {
        id: `org:${node.id}`,
        kind: 'agency',
        label: node.title,
        labelNe: node.titleNe ?? undefined,
        sub: `${branch} · ${tier} · Organogram`,
        subNe: `${branch} · ${tier} · सङ्गठन संरचना`,
        href: '/leadership/organogram',
        terms,
      },
      fields: prepareSearchFields([
        { text: node.title, weight: 1.25 },
        ...(node.titleNe ? [{ text: node.titleNe, weight: 1.25 }] : []),
        { text: terms, weight: 0.42 },
      ]),
      boost: node.tier === 'national' ? 20 : 0,
      tieBreak: node.title,
    }
  })
  return cachedOrgNodes
}

function getBlogIndex(): IndexedHit[] {
  if (cachedBlog) return cachedBlog
  try {
    cachedBlog = getAllPosts().map(post => {
      const terms = `${post.subtitle ?? ''} ${post.excerpt} ${post.category} ${post.tags.join(' ')} blog article guide`
      return {
        hit: {
          id: `blog:${post.slug}`,
          kind: 'blog',
          label: post.title,
          sub: `${post.category} · ${post.readingMinutes} min read`,
          href: `/blog/${encodeURIComponent(post.slug)}`,
          terms,
        },
        fields: prepareSearchFields([
          { text: post.title, weight: 1.25 },
          { text: terms, weight: 0.5 },
        ]),
        boost: 0,
        tieBreak: post.title,
      }
    })
  } catch {
    cachedBlog = []
  }
  return cachedBlog
}

function queryIndexed(index: IndexedHit[], rank: ReturnType<typeof createSearchRanker>, limit: number): SearchHit[] {
  const scored: { hit: SearchHit; score: number; tieBreak: string }[] = []
  for (let i = 0; i < index.length; i++) {
    const entry = index[i]!
    const base = rank(entry.fields)
    if (base === 0) continue
    scored.push({ hit: entry.hit, score: base + entry.boost, tieBreak: entry.tieBreak })
  }
  scored.sort((a, b) => b.score - a.score || a.tieBreak.localeCompare(b.tieBreak))
  return scored.slice(0, limit).map(row => row.hit)
}

export async function GET(request: Request) {
  const rawQ = new URL(request.url).searchParams.get('q') ?? ''
  const query = normalizeSearchText(rawQ)
  if (query.length < 2) {
    return NextResponse.json({ hits: [], partial: false }, { headers: cdnCache(600) })
  }

  const rank = createSearchRanker(query, expandQuerySynonyms(query))

  const [stocksRes, datasetsRes] = await Promise.all([
    withTimeout(fetchNepseStocks(), UPSTREAM_TIMEOUT_MS, []),
    withTimeout(searchDatasets(query, 8), UPSTREAM_TIMEOUT_MS, []),
  ])

  const stockHits: SearchHit[] = stocksRes.value
    .map(stock => ({
      stock,
      score: rank(
        prepareSearchFields([
          { text: stock.symbol, weight: 1.55 },
          { text: stock.companyName, weight: 1.2 },
          { text: `${stock.sector ?? ''} ${stock.asset_type ?? ''}`, weight: 0.35 },
        ]),
      ),
    }))
    .filter(row => row.score > 0)
    .sort((a, b) => b.score - a.score || a.stock.symbol.localeCompare(b.stock.symbol))
    .slice(0, 15)
    .map(({ stock }) => ({
      id: `stock:${stock.symbol}`,
      kind: 'stock',
      label: `${stock.symbol} · ${stock.companyName}`,
      sub: `${stock.sector || stock.asset_type || 'NEPSE listed security'} · ${stock.asset_type || 'Listed security'}`,
      href: `/market/${encodeURIComponent(stock.symbol)}`,
      terms: `${stock.symbol} ${stock.companyName} ${stock.sector ?? ''} ${stock.asset_type ?? ''} nepse stock share`,
      stock: {
        price: formatNpr(stock.ltp),
        change: `${stock.percentChange >= 0 ? '+' : ''}${stock.percentChange.toFixed(2)}%`,
        turnover: formatNpr(stock.turnover),
        positive: stock.percentChange >= 0,
      },
    }))

  const datasetHits: SearchHit[] = datasetsRes.value.slice(0, 8).map(dataset => ({
    id: `dataset:${dataset.id}`,
    kind: 'dataset',
    label: dataset.title,
    sub: `${dataset.organization?.title || 'Open Data Nepal'} · ${dataset.resources?.length ?? 0} resources`,
    subNe: `${dataset.organization?.title || 'Open Data Nepal'} · ${localizeDigits(dataset.resources?.length ?? 0, 'ne')} स्रोत`,
    href: `https://opendatanepal.com/dataset/${encodeURIComponent(dataset.name)}`,
    terms: `${dataset.name} ${dataset.organization?.title ?? ''} dataset open data`,
    external: true,
  }))

  const agencyHits: SearchHit[] = searchGovernmentAgencies(query, 6).map(agency => ({
    id: `agency:${agency.id}`,
    kind: 'agency',
    label: `${agency.name}${agency.acronym ? ` (${agency.acronym})` : ''}`,
    labelNe: agency.nameNe ? `${agency.nameNe}${agency.acronym ? ` (${agency.acronym})` : ''}` : undefined,
    sub: `${agency.categoryLabel} · ${agency.address}`,
    href: `/agencies?q=${encodeURIComponent(agency.acronym || agency.name)}`,
    terms: `${agency.nameNe} ${agency.acronym ?? ''} ${agency.services.join(' ')} government agency ministry`,
  }))

  const orgHits = queryIndexed(getOrgNodeIndex(), rank, 6)
  const partyHits = queryIndexed(getPartyIndex(), rank, 8)
  const leaderHits = queryIndexed(getLeaderIndex(), rank, 12)
  const blogHits = queryIndexed(getBlogIndex(), rank, 6)

  const partial = !stocksRes.ok || !datasetsRes.ok

  return NextResponse.json(
    {
      hits: [...partyHits, ...leaderHits, ...orgHits, ...blogHits, ...agencyHits, ...stockHits, ...datasetHits],
      partial,
    },
    { headers: cdnCache(partial ? 60 : 600) },
  )
}
