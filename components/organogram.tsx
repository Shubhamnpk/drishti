'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useEscapeScrollLock } from '@/hooks/use-escape-scroll-lock'
import { useLanguage } from '@/components/language-provider'
import type { Message } from '@/lib/i18n'
import { organogramKind, organogramNodeKind } from '@/lib/organogram-labels'
import { localizeOrgRecord } from '@/lib/organogram-records-ne'
import { initialOrganogramExpansion, type OrganogramTarget } from '@/lib/organogram-target'
import Link from 'next/link'
import { ConstitutionCitation } from '@/components/constitution-citation'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Crown,
  ExternalLink,
  Gavel,
  Globe,
  ListTree,
  MapPin,
  Maximize2,
  Minus,
  Network,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  Users,
  Vote,
  X,
} from 'lucide-react'
import {
  BRANCH_LABEL,
  BRANCH_ORDER,
  PROTOCOL,
  PROTOCOL_URL,
  DEFAULT_EXPANDED,
  getMinistryNodeId,
  ORG_NODES,
  ORG_VIEWS,
  TIER_LABEL,
  type OrgBranch,
  type OrgNode,
  type OrgTree,
} from '@/lib/organogram'
import { NEPAL_CABINET, NEPAL_LEADERSHIP, type NepalCabinetMember, type NepalTally } from '@/lib/nepal-snapshot'
import { partyBranding } from '@/lib/party-branding'
import {
  allocateCounts,
  MAX_HEMICYCLE_DOTS,
  ParliamentHemicycle,
  type DotGroup,
} from '@/components/parliament-hemicycle'

type ViewKey = keyof typeof ORG_VIEWS
type DisplayMode = 'chart' | 'outline'
const branchNe: Record<OrgBranch,string> = {executive:'कार्यपालिका',legislature:'व्यवस्थापिका',judiciary:'न्यायपालिका',constitutional:'संवैधानिक निकाय',state:'समन्वय'}
const branchMessage = (branch:OrgBranch):Message => ({en:BRANCH_LABEL[branch],ne:branchNe[branch]})

const BRANCH_ICON: Record<OrgBranch, typeof Crown> = {
  executive: Crown,
  legislature: Vote,
  judiciary: Gavel,
  constitutional: ShieldCheck,
  state: Users,
}

function collectIds(nodes: OrgTree[]): string[] {
  const out: string[] = []
  const walk = (list: OrgTree[]) => {
    for (const node of list) {
      out.push(node.id)
      if (node.children) walk(node.children)
    }
  }
  walk(nodes)
  return out
}

function collectExpandable(nodes: OrgTree[]): string[] {
  const out: string[] = []
  const walk = (list: OrgTree[]) => {
    for (const node of list) {
      if (node.children?.length) {
        out.push(node.id)
        walk(node.children)
      }
    }
  }
  walk(nodes)
  return out
}

function buildDirectChildCounts(nodes: OrgTree[]): Record<string, number> {
  const counts: Record<string, number> = {}
  const walk = (list: OrgTree[]) => {
    for (const node of list) {
      if (node.children?.length) {
        counts[node.id] = node.children.length
        walk(node.children)
      }
    }
  }
  walk(nodes)
  return counts
}

function findAncestorPath(nodes: OrgTree[], targetId: string, acc: string[] = []): string[] | null {
  for (const node of nodes) {
    const next = [...acc, node.id]
    if (node.id === targetId) return next
    if (node.children) {
      const hit = findAncestorPath(node.children, targetId, next)
      if (hit) return hit
    }
  }
  return null
}

function findTreeNode(nodes: OrgTree[], targetId: string): OrgTree | null {
  for (const node of nodes) {
    if (node.id === targetId) return node
    if (node.children) {
      const hit = findTreeNode(node.children, targetId)
      if (hit) return hit
    }
  }
  return null
}

/** Auto-expand any visible single-child nodes while keeping nodes with 2+ children collapsed. */
function autoExpandSingles(nodes: OrgTree[], base: Set<string>): Set<string> {
  const next = new Set(base)
  const walk = (list: OrgTree[]) => {
    for (const node of list) {
      if (!node.children?.length) continue
      if (node.children.length === 1) next.add(node.id)
      if (next.has(node.id)) walk(node.children)
    }
  }
  walk(nodes)
  return next
}

function expandSetForLevel(nodes: OrgTree[], level: number, depth = 0): Set<string> {
  const out = new Set<string>()
  const walk = (list: OrgTree[], currentDepth: number) => {
    for (const node of list) {
      if (node.children?.length) {
        if (currentDepth < level) out.add(node.id)
        walk(node.children, currentDepth + 1)
      }
    }
  }
  walk(nodes, depth)
  return autoExpandSingles(nodes, out)
}

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false
  for (const value of a) if (!b.has(value)) return false
  return true
}

function pruneTree(nodes: OrgTree[], matches: Set<string>): OrgTree[] {
  const out: OrgTree[] = []
  for (const node of nodes) {
    const kids = node.children ? pruneTree(node.children, matches) : []
    if (matches.has(node.id) || kids.length) {
      out.push({ id: node.id, children: kids.length ? kids : undefined })
    }
  }
  return out
}

function searchableText(node: OrgNode): string {
  return [
    node.title,
    node.titleNe ?? '',
    node.romanNe ?? '',
    node.summary,
    node.article ?? '',
    node.kind ?? '',
    node.tagline ?? '',
    node.address ?? '',
    ...(node.services ?? []),
    BRANCH_LABEL[node.branch],
    TIER_LABEL[node.tier],
    ...(node.holders ?? []).flatMap(holder => [holder.name, holder.role ?? '']),
    ...(node.duties ?? []),
  ]
    .join(' ')
    .toLowerCase()
}

function primaryProfile(node: OrgNode): string | null {
  if (node.holders?.length === 1 && node.holders[0].href) return node.holders[0].href
  return null
}

function OfficeBadge({ node, outline = false }: { node: OrgNode; outline?: boolean }) {
  const protocol = PROTOCOL[node.id]
  const className = outline ? 'org-outline-rank' : 'org-node-rank'
  if (protocol && ['president', 'vice-president', 'pm'].includes(node.id)) {
    const label = `Protocol order ${protocol.order} · ${protocol.office}`
    return <span className={className} aria-label={label} title={label}>P{protocol.order}</span>
  }
  return node.rank ? <span className={className} aria-label={`Level ${node.rank}`}>{node.rank}</span> : null
}

function holderLine(node: OrgNode, language: 'en' | 'ne'): string | null {
  if (node.id === 'local-executive') return language === 'ne' ? '७५३ प्रमुख, अध्यक्ष र उपप्रमुखहरू' : '753 mayors, chairs & deputies'
  if (node.id === 'dao') return language === 'ne' ? '७७ प्रमुख जिल्ला अधिकारी' : '77 Chief District Officers'
  if (node.id === 'ward-committee') return language === 'ne' ? 'वडाध्यक्ष र ४ सदस्य' : 'Ward chair & 4 members'
  const holders = node.holders
  if (!holders?.length) return node.tagline ?? null
  if (holders.length === 1) return holders[0].name
  return `${holders[0].name} + ${holders.length - 1} more`
}

type SeatSnap = {
  title: string
  subtitle: string
  totalLabel: string
  tally: readonly NepalTally[]
}

const SNAPSHOT_BY_NODE: Record<string, SeatSnap[]> = {
  parliament: [
    {
      title: 'House of Representatives',
      subtitle: `${NEPAL_LEADERSHIP.counts.federalFptp} FPTP · ${NEPAL_LEADERSHIP.counts.federalPr} PR`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.federal} seats`,
      tally: NEPAL_LEADERSHIP.federal,
    },
    {
      title: 'National Assembly',
      subtitle: `${NEPAL_LEADERSHIP.counts.nationalAssembly - NEPAL_LEADERSHIP.nationalNominated} elected · ${NEPAL_LEADERSHIP.nationalNominated} nominated`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.nationalAssembly}/${NEPAL_LEADERSHIP.counts.nationalAssemblySeats} seats`,
      tally: NEPAL_LEADERSHIP.national,
    },
  ],
  hor: [
    {
      title: 'Party seat composition · 2082 BS',
      subtitle: `${NEPAL_LEADERSHIP.counts.federalFptp} constituency · ${NEPAL_LEADERSHIP.counts.federalPr} proportional`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.federal} seats`,
      tally: NEPAL_LEADERSHIP.federal,
    },
  ],
  na: [
    {
      title: 'Party seat composition · Upper house',
      subtitle: `${NEPAL_LEADERSHIP.counts.nationalAssembly - NEPAL_LEADERSHIP.nationalNominated} elected · ${NEPAL_LEADERSHIP.nationalNominated} nominated`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.nationalAssembly} of ${NEPAL_LEADERSHIP.counts.nationalAssemblySeats}`,
      tally: NEPAL_LEADERSHIP.national,
    },
  ],
  'provincial-assembly': [
    {
      title: 'All 7 Provincial Assemblies · 2079 BS',
      subtitle: `${NEPAL_LEADERSHIP.counts.provincialFptp} FPTP · ${NEPAL_LEADERSHIP.counts.provincialPr} PR · ${NEPAL_LEADERSHIP.counts.provincialVacant} vacant`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.provincial} seats`,
      tally: NEPAL_LEADERSHIP.provincial,
    },
  ],
  'provincial-government': [
    {
      title: 'Provincial Assemblies seat mix',
      subtitle: `${NEPAL_LEADERSHIP.counts.provincialFptp} FPTP · ${NEPAL_LEADERSHIP.counts.provincialPr} PR`,
      totalLabel: `${NEPAL_LEADERSHIP.counts.provincial} seats`,
      tally: NEPAL_LEADERSHIP.provincial,
    },
  ],
  'local-assembly': [
    {
      title: 'Local elected representatives · 2079 BS',
      subtitle: `Across 753 local units · ${NEPAL_LEADERSHIP.counts.vacant} vacant`,
      totalLabel: new Intl.NumberFormat('en-IN').format(NEPAL_LEADERSHIP.counts.local),
      tally: NEPAL_LEADERSHIP.local,
    },
  ],
  'local-government': [
    {
      title: 'Local elected representatives · 2079 BS',
      subtitle: `Across 753 local units · ${NEPAL_LEADERSHIP.counts.vacant} vacant`,
      totalLabel: new Intl.NumberFormat('en-IN').format(NEPAL_LEADERSHIP.counts.local),
      tally: NEPAL_LEADERSHIP.local,
    },
  ],
}

const CABINET_BY_NODE: Record<string, NepalCabinetMember> = {
  pm: NEPAL_CABINET.pm,
  'council-of-ministers': NEPAL_CABINET.pm,
  'ministry-opmcm': NEPAL_CABINET.pm,
  'ministry-defence': NEPAL_CABINET.pm,
  ...Object.fromEntries(
    NEPAL_CABINET.ministers.map(member => [
      getMinistryNodeId(member.portfolio.replace(/^Minister of /, 'Ministry of ')),
      member,
    ]),
  ),
}

function SeatSnapshot({ snap }: { snap: SeatSnap }) {
  const totalSeats = snap.tally.reduce((sum, item) => sum + item.seats, 0)
  const scaled =
    totalSeats > MAX_HEMICYCLE_DOTS
      ? allocateCounts(
          MAX_HEMICYCLE_DOTS,
          snap.tally.map(item => item.seats),
        )
      : null
  const groups: DotGroup[] = snap.tally.map((item, i) => ({
    label: item.label,
    slug: item.slug,
    count: item.seats,
    dots: scaled ? scaled[i] : item.seats,
    color: partyBranding(item.slug).color,
  }))
  return (
    <div className="org-snap-card flex flex-col gap-[.5rem] [padding:.7rem_.78rem] rounded-[10px] bg-sunken [border:1px_solid_var(--border-light)]">
      <div className="org-snap-head">
        <div>
          <strong>{snap.title}</strong>
          <small>{snap.subtitle}</small>
        </div>
        <span className="org-snap-total flex-none [padding:.18rem_.5rem] rounded-[999px] bg-elevated [border:1px_solid_var(--border)] text-text text-type-caption font-bold tabular-nums">{snap.totalLabel}</span>
      </div>
      <ParliamentHemicycle
        groups={groups}
        totalCount={totalSeats}
        title="Seats by party"
        unit="seats"
        compact
      />
    </div>
  )
}

const STACK_GAP = 10
const STACK_BUS_OFFSET = 12
const STACK_MIN_ITEMS = 3
const STACK_MAX_ROWS = 4
const TREE_GAP = 14
const STAGE_PAD = 28

type OrgPos = { x: number; y: number }
type OrgMetrics = { w: number; h: number; link: number; gap: number }
type VisibleStructure = {
  order: string[]
  kids: Record<string, string[]>
  parent: Record<string, string | null>
  rootIds: string[]
  depth: Record<string, number>
}
type PlacedBox = { id: string; x: number; y: number; hasRightBus: boolean }
type SubUnit = { rootHasRightBus: boolean; nodes: PlacedBox[] }
type ChildSlot =
  | { kind: 'branch'; id: string }
  | { kind: 'stack'; ids: string[]; hasBus: boolean }
type OrgLayout = {
  openingCenter?: number
  positions: Map<string, OrgPos>
  shiftX: number
  shiftY: number
  stageWidth: number
  stageHeight: number
}

function buildVisible(nodes: OrgTree[], expanded: Set<string>, searching: boolean): VisibleStructure {
  const order: string[] = []
  const kids: Record<string, string[]> = {}
  const parent: Record<string, string | null> = {}
  const depth: Record<string, number> = {}
  const walk = (list: OrgTree[], p: string | null, d: number): string[] => {
    const ids: string[] = []
    for (const treeNode of list) {
      const id = treeNode.id
      parent[id] = p
      depth[id] = d
      order.push(id)
      ids.push(id)
      if (treeNode.children?.length && (searching || expanded.has(id))) {
        kids[id] = walk(treeNode.children, id, d + 1)
      } else {
        kids[id] = []
      }
    }
    return ids
  }
  const rootIds = walk(nodes, null, 0)
  return { order, kids, parent, rootIds, depth }
}

/** Partition children into branched subtrees and unbranched vertical columns (max 4 per column when 3+ unbranched). */
function partitionChildren(childIds: string[], expandable: Set<string>): ChildSlot[] {
  if (!childIds.length) return []
  const branched: string[] = []
  const unbranched: string[] = []
  for (const cid of childIds) {
    if (expandable.has(cid)) branched.push(cid)
    else unbranched.push(cid)
  }
  if (unbranched.length < STACK_MIN_ITEMS) {
    return childIds.map(cid =>
      expandable.has(cid) ? { kind: 'branch', id: cid } : { kind: 'stack', ids: [cid], hasBus: false },
    )
  }
  const stackSlots: ChildSlot[] = []
  for (let i = 0; i < unbranched.length; i += STACK_MAX_ROWS) {
    stackSlots.push({
      kind: 'stack',
      ids: unbranched.slice(i, i + STACK_MAX_ROWS),
      hasBus: true,
    })
  }
  const branchSlots: ChildSlot[] = branched.map(id => ({ kind: 'branch', id }))
  return expandable.has(childIds[0]) ? [...branchSlots, ...stackSlots] : [...stackSlots, ...branchSlots]
}

function getStackNodeIds(structure: VisibleStructure, expandable: Set<string>): Set<string> {
  const ids = new Set<string>()
  for (const id of structure.order) {
    const childIds = structure.kids[id] ?? []
    for (const slot of partitionChildren(childIds, expandable)) {
      if (slot.kind === 'stack' && slot.hasBus) {
        for (const cid of slot.ids) ids.add(cid)
      }
    }
  }
  return ids
}

/** Place sibling units left-to-right using 2D Y-overlap contour checks so deep subtrees never bloat upper levels. */
function packUnits(units: SubUnit[], m: OrgMetrics, gap: number): { placed: PlacedBox[]; rootXs: number[] } {
  const placed: PlacedBox[] = []
  const rootXs: number[] = []
  let prevRootX = 0
  let prevRootHasRightBus = false

  units.forEach((unit, index) => {
    let offset = index === 0 ? 0 : prevRootX + m.w + (prevRootHasRightBus ? STACK_BUS_OFFSET + 4 : 0) + gap
    if (index > 0) {
      for (const a of unit.nodes) {
        const aLeft = a.x - m.w / 2
        for (const b of placed) {
          if (a.y < b.y + m.h + 2 && a.y + m.h + 2 > b.y) {
            const bRight = b.x + m.w / 2 + (b.hasRightBus ? STACK_BUS_OFFSET + 4 : 0)
            offset = Math.max(offset, bRight + gap - aLeft)
          }
        }
      }
    }
    for (const item of unit.nodes) {
      placed.push({ id: item.id, x: offset + item.x, y: item.y, hasRightBus: item.hasRightBus })
    }
    rootXs.push(offset)
    prevRootX = offset
    prevRootHasRightBus = unit.rootHasRightBus
  })

  return { placed, rootXs }
}

function layoutSubtree(id: string, kids: Record<string, string[]>, expandable: Set<string>, m: OrgMetrics): SubUnit {
  const childIds = kids[id] ?? []
  if (!childIds.length) {
    return { rootHasRightBus: false, nodes: [{ id, x: 0, y: 0, hasRightBus: false }] }
  }

  const slots = partitionChildren(childIds, expandable)
  const units: SubUnit[] = slots.map(slot => {
    if (slot.kind === 'branch') {
      return layoutSubtree(slot.id, kids, expandable, m)
    }
    return {
      rootHasRightBus: slot.hasBus,
      nodes: slot.ids.map((cid, index) => ({
        id: cid,
        x: 0,
        y: index * (m.h + STACK_GAP),
        hasRightBus: slot.hasBus,
      })),
    }
  })

  const { placed, rootXs } = packUnits(units, m, m.gap)
  const centerX = (rootXs[0] + rootXs[rootXs.length - 1]) / 2
  const nodes: PlacedBox[] = [{ id, x: 0, y: 0, hasRightBus: false }]
  for (const item of placed) {
    nodes.push({
      id: item.id,
      x: item.x - centerX,
      y: item.y + m.h + m.link,
      hasRightBus: item.hasRightBus,
    })
  }
  return { rootHasRightBus: false, nodes }
}

function computeTreePositions(
  structure: VisibleStructure,
  expandable: Set<string>,
  m: OrgMetrics,
): Map<string, OrgPos> {
  const out = new Map<string, OrgPos>()
  if (!structure.rootIds.length) return out
  const units = structure.rootIds.map(rootId => layoutSubtree(rootId, structure.kids, expandable, m))
  const { placed } = packUnits(units, m, TREE_GAP)
  for (const item of placed) out.set(item.id, { x: item.x, y: item.y })
  return out
}

export function Organogram({ initialTarget = null }: { initialTarget?: OrganogramTarget | null }) {
  const [view, setView] = useState<ViewKey>('branch')
  const [displayMode, setDisplayMode] = useState<DisplayMode>('chart')
  const {locale:language,setLocale:setLanguage,t}=useLanguage()
  const [expanded, setExpanded] = useState<Set<string>>(() =>
    autoExpandSingles(ORG_VIEWS.branch.tree, initialOrganogramExpansion(ORG_VIEWS.branch.tree, DEFAULT_EXPANDED.branch, initialTarget)),
  )
  const [selectedId, setSelectedId] = useState<string>(initialTarget ?? 'president')
  const initialFocusDone = useRef(false)
  const [query, setQuery] = useState('')
  const [branchFilter, setBranchFilter] = useState<OrgBranch | null>(null)
  const [mobileOptions, setMobileOptions] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [mobileChart, setMobileChart] = useState(false)
  const gesture = useRef<{ x: number; y: number; distance: number; scale: number } | null>(null)
  const pinchScroll = useRef<{ left: number; top: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [isPanning, setIsPanning] = useState(false)

  const rootRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const modalScrollRef = useRef<HTMLDivElement | null>(null)
  const panStateRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const didDragRef = useRef(false)

  const [env, setEnv] = useState({ w: 160, h: 66, link: 20, gap: 12, canvasW: 964 })
  const [layout, setLayout] = useState<OrgLayout | null>(null)
  const layoutRef = useRef<OrgLayout | null>(null)
  const renderedZoomRef = useRef(1)
  const scrollAnchorRef = useRef<{ dx: number; dy: number } | null>(null)
  const scrollTargetRef = useRef<{ x: number; y: number } | null>(null)
  const resetScrollRef = useRef(true)
  const actionRef = useRef<
    { type: 'toggle'; id: string; willExpand: boolean } | { type: 'focus'; id: string } | { type: 'reset' } | null
  >(null)
  const modeRef = useRef('')
  const envKeyRef = useRef('')

  const { tree } = ORG_VIEWS[view]
  const displayRecords = useMemo(() => new Map<string, OrgNode>(), [language])
  const displayRecord = useCallback((node: OrgNode) => {
    if (language === 'en') return node
    const cached = displayRecords.get(node.id)
    if (cached) return cached
    const localized = localizeOrgRecord(node, language)
    displayRecords.set(node.id, localized)
    return localized
  }, [displayRecords, language])
  const rawQuery = query.trim().toLowerCase()
  const searching = rawQuery.length > 0

  const directChildCounts = useMemo(() => buildDirectChildCounts(tree), [tree])

  const matches = useMemo(() => {
    if (!searching) return new Set<string>()
    const ids = collectIds(tree)
    const found = new Set<string>()
    for (const id of ids) {
      const node = ORG_NODES[id]
      if (node && (searchableText(node).includes(rawQuery) || searchableText(displayRecord(node)).includes(rawQuery) || organogramNodeKind(node, language).includes(rawQuery))) found.add(id)
    }
    return found
  }, [rawQuery, searching, tree, language, displayRecord])

  const displayTree = useMemo(() => (searching ? pruneTree(tree, matches) : tree), [matches, searching, tree])

  const expandableIds = useMemo(() => new Set(collectExpandable(tree)), [tree])
  const visible = useMemo(() => buildVisible(displayTree, expanded, searching), [displayTree, expanded, searching])

  const selectedRaw = ORG_NODES[selectedId] ?? ORG_NODES['president']
  const selected = displayRecord(selectedRaw)
  const protocol = PROTOCOL[selected.id]
  const selectedSnapshots = SNAPSHOT_BY_NODE[selected.id] ?? null
  const selectedCabinet = CABINET_BY_NODE[selected.id] ?? null
  const selectedPath = useMemo(() => {
    const pathIds = findAncestorPath(tree, selected.id) ?? []
    return pathIds.map(id => ORG_NODES[id]).filter(Boolean).map(displayRecord)
  }, [selected.id, tree, displayRecord])

  const selectedChildren = useMemo(() => {
    const hit = findTreeNode(tree, selectedId)
    return (hit?.children ?? []).map(child => ORG_NODES[child.id]).filter(Boolean).map(displayRecord)
  }, [selectedId, tree, displayRecord])

  useEscapeScrollLock(modalOpen, () => setModalOpen(false))

  useEffect(() => {
    if (modalOpen && modalScrollRef.current) {
      modalScrollRef.current.scrollTop = 0
    }
  }, [modalOpen, selectedId])

  const switchView = (next: ViewKey) => {
    if (next === view) return
    actionRef.current = { type: 'reset' }
    setView(next)
    setExpanded(autoExpandSingles(ORG_VIEWS[next].tree, new Set(DEFAULT_EXPANDED[next])))
    setQuery('')
    setBranchFilter(null)
    setZoom(1)
    setModalOpen(false)
  }

  const selectNode = (id: string) => {
    if (didDragRef.current) return
    setSelectedId(id)
    setModalOpen(true)
  }

  const scrollToNodeOnCanvas = useCallback(
    (id: string) => {
      const canvas = canvasRef.current
      const curLayout = layoutRef.current
      if (!canvas || !curLayout) return
      const pos = curLayout.positions.get(id)
      if (!pos) return
      const targetX = (pos.x + curLayout.shiftX) * zoom - canvas.clientWidth / 2
      const targetY = (pos.y + curLayout.shiftY + env.h / 2) * zoom - canvas.clientHeight / 2
      canvas.scrollTo({
        left: Math.max(0, targetX),
        top: Math.max(0, targetY),
        behavior: 'smooth',
      })
    },
    [env.h, zoom],
  )

  const revealAndFocusNode = useCallback(
    (id: string, closeModal = false) => {
      const path = findAncestorPath(tree, id)
      const ancestorsToAdd = path ? path.slice(0, -1) : []
      const needsExpand = ancestorsToAdd.some(ancestorId => !expanded.has(ancestorId))
      if (needsExpand) {
        actionRef.current = { type: 'focus', id }
        setExpanded(prev => {
          const next = new Set(prev)
          for (const ancestorId of ancestorsToAdd) next.add(ancestorId)
          return autoExpandSingles(tree, next)
        })
      } else if (displayMode === 'chart') {
        scrollToNodeOnCanvas(id)
      }
      setSelectedId(id)
      setDisplayMode('chart')
      if (closeModal) setModalOpen(false)
    },
    [displayMode, expanded, scrollToNodeOnCanvas, tree],
  )

  const toggleNode = (id: string) => {
    const willExpand = !expanded.has(id)
    actionRef.current = { type: 'toggle', id, willExpand }
    setExpanded(previous => {
      const next = new Set(previous)
      if (!willExpand) {
        next.delete(id)
        return next
      }
      next.add(id)
      const target = findTreeNode(tree, id)
      return target?.children ? autoExpandSingles(target.children, next) : next
    })
  }

  useLayoutEffect(() => {
    const measure = () => {
      const root = rootRef.current
      const canvas = canvasRef.current
      if (!root || !canvas) return
      const styles = getComputedStyle(root)
      const read = (name: string, fallback: number) => {
        const value = parseFloat(styles.getPropertyValue(name))
        return Number.isFinite(value) ? value : fallback
      }
      const next = {
        w: read('--org-node-w', 160),
        h: read('--org-node-h', 66),
        link: read('--org-link', 20),
        gap: read('--org-child-gap', 12),
        canvasW: canvas.clientWidth,
      }
      setEnv(previous =>
        Math.abs(previous.w - next.w) < 0.1 &&
        Math.abs(previous.h - next.h) < 0.1 &&
        Math.abs(previous.link - next.link) < 0.1 &&
        Math.abs(previous.gap - next.gap) < 0.1 &&
        Math.abs(previous.canvasW - next.canvasW) < 1
          ? previous
          : next,
      )
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [displayMode, language])

  useLayoutEffect(() => {
    if (searching && matches.size === 0) {
      layoutRef.current = null
      setLayout(null)
      return
    }
    const m: OrgMetrics = { w: env.w, h: env.h, link: env.link, gap: env.gap }
    const stackIds = getStackNodeIds(visible, expandableIds)
    const action = actionRef.current
    actionRef.current = null
    const mode = `${view}|${rawQuery}`
    const envKey = `${env.w}|${env.h}|${env.link}|${env.gap}|${env.canvasW}`
    const prevLayout = layoutRef.current
    const prevAnchorPos =
      action?.type === 'toggle' && prevLayout ? prevLayout.positions.get(action.id) : undefined

    const positions = computeTreePositions(visible, expandableIds, m)
    const shouldAnchor =
      action?.type === 'toggle' &&
      Boolean(prevLayout) &&
      Boolean(prevAnchorPos) &&
      mode === modeRef.current &&
      envKey === envKeyRef.current

    modeRef.current = mode
    envKeyRef.current = envKey

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const id of visible.order) {
      const pos = positions.get(id)
      if (!pos) continue
      minX = Math.min(minX, pos.x - m.w / 2)
      maxX = Math.max(maxX, pos.x + m.w / 2 + (stackIds.has(id) ? STACK_BUS_OFFSET + 4 : 0))
      minY = Math.min(minY, pos.y)
      maxY = Math.max(maxY, pos.y + m.h)
    }
    if (!Number.isFinite(minX)) {
      minX = 0
      maxX = 0
      minY = 0
      maxY = 0
    }
    const contentW = maxX - minX
    const contentH = maxY - minY
    const canvasW = canvasRef.current?.clientWidth || env.canvasW
    const stageWidth = Math.max(canvasW, contentW + STAGE_PAD * 2)
    const stageHeight = contentH + STAGE_PAD * 2
    const shiftX = (stageWidth - contentW) / 2 - minX
    const shiftY = STAGE_PAD - minY
    const nextLayout: OrgLayout = { positions, shiftX, shiftY, stageWidth, stageHeight }

    const nextAnchorPos = action?.type === 'toggle' ? positions.get(action.id) : undefined
    const focusPos = action?.type === 'focus' ? positions.get(action.id) : undefined
    if (shouldAnchor && prevLayout && prevAnchorPos && nextAnchorPos) {
      scrollAnchorRef.current = {
        dx: nextAnchorPos.x + shiftX - (prevAnchorPos.x + prevLayout.shiftX),
        dy: nextAnchorPos.y + shiftY - (prevAnchorPos.y + prevLayout.shiftY),
      }
      scrollTargetRef.current = null
      resetScrollRef.current = false
    } else if (focusPos) {
      scrollTargetRef.current = {
        x: focusPos.x + shiftX,
        y: focusPos.y + shiftY + m.h / 2,
      }
      scrollAnchorRef.current = null
      resetScrollRef.current = false
    } else {
      scrollTargetRef.current = null
      scrollAnchorRef.current = null
      resetScrollRef.current = true
    }

    const mobile = window.matchMedia('(width < 40rem)').matches
    setMobileChart(mobile)
    if (mobile && resetScrollRef.current) {
      const root = visible.rootIds[0]
      const branches = view === 'branch'
        ? ['executive', 'legislature', 'judiciary']
        : (visible.kids[root] ?? []).slice(0, 3)
      const centers = branches.flatMap(id => {
        const pos = positions.get(id)
        return pos ? [pos.x + shiftX] : []
      })
      if (centers.length) {
        const left = Math.min(...centers)
        const right = Math.max(...centers)
        nextLayout.openingCenter = (left + right) / 2
        // Keep labels readable on narrow phones, even if the outer cards peek offscreen.
        setZoom(Math.min(1, Math.max(0.85, (canvasW - 12) / (right - left + m.w))))
      } else {
        nextLayout.openingCenter = (positions.get(root)?.x ?? 0) + shiftX
        setZoom(1)
      }
    } else if (!mobile && mobileChart) {
      setZoom(1)
    }
    layoutRef.current = nextLayout
    setLayout(nextLayout)
  }, [view, rawQuery, searching, matches, visible, expandableIds, env])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    // Wait for the measured mobile layout before consuming its initial scroll position.
    if (layoutRef.current?.openingCenter != null && layout !== layoutRef.current) return
    if (layout && canvas && displayMode === 'chart') {
      if (pinchScroll.current) {
        canvas.scrollTo(pinchScroll.current)
        pinchScroll.current = null
      } else if (resetScrollRef.current) {
        const center = layout.openingCenter ?? layout.stageWidth / 2
        canvas.scrollLeft = Math.max(0, center * zoom - canvas.clientWidth / 2)
        canvas.scrollTop = 0
      } else if (scrollTargetRef.current) {
        canvas.scrollLeft = Math.max(0, scrollTargetRef.current.x * zoom - canvas.clientWidth / 2)
        canvas.scrollTop = Math.max(0, scrollTargetRef.current.y * zoom - canvas.clientHeight / 2)
      } else if (scrollAnchorRef.current) {
        canvas.scrollLeft += scrollAnchorRef.current.dx * zoom
        canvas.scrollTop += scrollAnchorRef.current.dy * zoom
      } else if (zoom !== renderedZoomRef.current) {
        const prevZoom = renderedZoomRef.current
        const centerX = (canvas.scrollLeft + canvas.clientWidth / 2) / prevZoom
        const centerY = (canvas.scrollTop + canvas.clientHeight / 2) / prevZoom
        canvas.scrollLeft = Math.max(0, centerX * zoom - canvas.clientWidth / 2)
        canvas.scrollTop = Math.max(0, centerY * zoom - canvas.clientHeight / 2)
      }
      renderedZoomRef.current = zoom
    }
    scrollTargetRef.current = null
    scrollAnchorRef.current = null
    resetScrollRef.current = false
  }, [layout, zoom, displayMode])

  // Wait for the measured chart (including the responsive zoom) to commit.
  // A one-time deep-link focus must not be consumed by the initial root layout
  // or run again when the user pans, resizes, searches or changes views.
  useEffect(() => {
    if (!initialTarget || initialFocusDone.current || !layout || displayMode !== 'chart') return
    const frame = window.requestAnimationFrame(() => {
      const canvas = canvasRef.current
      if (!canvas || layout !== layoutRef.current) return
      const node = canvas.querySelector<HTMLButtonElement>(`[data-node-id="${initialTarget}"]`)
      if (!node) return
      initialFocusDone.current = true
      canvas.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' })
      const bounds = canvas.getBoundingClientRect()
      const box = node.getBoundingClientRect()
      canvas.scrollLeft += box.left + box.width / 2 - bounds.left - canvas.clientWidth / 2
      canvas.scrollTop += box.top + box.height / 2 - bounds.top - canvas.clientHeight / 2
      node.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [initialTarget, layout, zoom, displayMode])
  const minZoom = mobileChart && layout ? Math.min(0.4, env.canvasW / layout.stageWidth) : 0.4
  const maxZoom = mobileChart ? 2 : 1.3

  // Track the chart coordinate under the fingers, including centering space at low zoom.
  function startGesture(event: React.TouchEvent<HTMLDivElement>) {
    if (!mobileChart || !layout) return
    const [a, b = a] = Array.from(event.touches)
    if (!a) {
      gesture.current = null
      return
    }
    const canvas = event.currentTarget
    const box = canvas.getBoundingClientRect()
    const x = (a.clientX + b.clientX) / 2 - box.left - canvas.clientLeft
    const y = (a.clientY + b.clientY) / 2 - box.top - canvas.clientTop
    gesture.current = {
      x: (canvas.scrollLeft + x - Math.max(0, (canvas.clientWidth - layout.stageWidth * zoom) / 2)) / zoom,
      y: (canvas.scrollTop + y - Math.max(0, (canvas.clientHeight - layout.stageHeight * zoom) / 2)) / zoom,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      scale: zoom,
    }
  }

  function moveGesture(event: React.TouchEvent<HTMLDivElement>) {
    const start = gesture.current
    if (!start || !layout || !mobileChart) return
    const [a, b = a] = Array.from(event.touches)
    const canvas = event.currentTarget
    const box = canvas.getBoundingClientRect()
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    const scale = start.distance ? Math.min(maxZoom, Math.max(minZoom, start.scale * distance / start.distance)) : start.scale
    const left = start.x * scale - (a.clientX + b.clientX) / 2 + box.left + canvas.clientLeft
    const top = start.y * scale - (a.clientY + b.clientY) / 2 + box.top + canvas.clientTop
    if (scale === zoom) canvas.scrollTo(left, top)
    else {
      pinchScroll.current = { left, top }
      setZoom(scale)
    }
  }

  const fitToScreen = () => {
    const canvas = canvasRef.current
    if (!canvas || !layout) return
    if (mobileChart) {
      canvas.scrollTo(0, 0)
      setZoom(Math.min(1, canvas.clientWidth / layout.stageWidth))
      return
    }
    const next = Math.min(1, Math.max(0.4, (canvas.clientWidth - 12) / layout.stageWidth))
    setZoom(Math.round(next * 100) / 100)
  }

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((mobileChart && event.pointerType === 'touch') || event.button !== 0) return
    const target = event.target as HTMLElement
    if (target.closest('button, a, input')) return
    const canvas = canvasRef.current
    if (!canvas) return
    didDragRef.current = false
    panStateRef.current = {
      x: event.clientX,
      y: event.clientY,
      left: canvas.scrollLeft,
      top: canvas.scrollTop,
    }
    setIsPanning(true)
  }

  const handleCanvasPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const pan = panStateRef.current
    const canvas = canvasRef.current
    if (!pan || !canvas) return
    const dx = event.clientX - pan.x
    const dy = event.clientY - pan.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDragRef.current = true
    canvas.scrollLeft = pan.left - dx
    canvas.scrollTop = pan.top - dy
  }

  const handleCanvasPointerUp = () => {
    panStateRef.current = null
    setIsPanning(false)
    window.setTimeout(() => {
      didDragRef.current = false
    }, 0)
  }

  const allExpanded = useMemo(() => new Set(collectExpandable(tree)), [tree])
  const levelSets = useMemo(() => [1, 2, 3].map(level => ({ level, set: expandSetForLevel(tree, level) })), [tree])

  const totalInView = useMemo(() => collectIds(tree).length, [tree])
  const SelectedIcon = BRANCH_ICON[selected.branch]

  const renderNode = (id: string) => {
    const original = ORG_NODES[id]
    const node = original && displayRecord(original)
    const pos = layout?.positions.get(id)
    if (!node || !layout || !pos) return null
    const isRoot = visible.parent[id] === null
    const expandable = expandableIds.has(id)
    const childCount = visible.kids[id]?.length ?? 0
    const totalKids = directChildCounts[id] ?? 0
    const isExpanded = searching ? childCount > 0 : expanded.has(id)
    const isSelected = node.id === selectedId
    const isMatch = searching && matches.has(node.id)
    const isDimmed = Boolean(branchFilter && node.branch !== branchFilter && !isRoot)
    const line = holderLine(node, language)
    const profileHref = primaryProfile(node)
    const Icon = BRANCH_ICON[node.branch]

    return (
      <div
        key={id}
        className="org-node-row"
        style={{
          left: pos.x + layout.shiftX - env.w / 2,
          top: pos.y + layout.shiftY,
          width: env.w,
          height: env.h,
        }}
      >
        <button
          type="button"
          className={`org-node${isSelected ? ' is-selected' : ''}${isMatch ? ' is-match' : ''}${isRoot ? ' is-root' : ''}${isDimmed ? ' is-dim' : ''}`}
          data-branch={node.branch}
          data-node-id={node.id}
          aria-pressed={isSelected}
          style={{ width: env.w, height: env.h }}
          title={node.title}
          onClick={() => selectNode(node.id)}
        >
          <span className="org-node-icon">
            <Icon size={15} />
          </span>
          <span className="org-node-text">
            <span className="org-node-kind">
              <OfficeBadge node={node} />
              <span>
                {organogramNodeKind(original, language)}
              </span>
            </span>
            <strong>{language === 'ne' ? node.titleNe ?? node.title : node.title}</strong>
            {line && <span className="org-node-sub mt-[.05rem] text-text-secondary text-type-precise-0p56rem leading-[1.2] overflow-hidden text-ellipsis whitespace-nowrap max-w-[100%]">{line}</span>}
          </span>
          {isMatch && <span className="org-node-hit absolute top-[.18rem] right-[.18rem] [padding:.08rem_.24rem] rounded-[999px] [background:var(--warning)] text-white text-type-precise-0p4rem [font-weight:750] tracking-[.05em] uppercase">{t({en:"Match",ne:"मेल"})}</span>}
        </button>
        {profileHref && (
          <Link
            href={profileHref}
            className="org-node-profile"
            aria-label={`Open profile for ${node.title}`}
            title="Open profile"
          >
            <ArrowUpRight size={12} />
          </Link>
        )}
        {expandable && (
          <button
            type="button"
            className={`org-node-toggle${!isExpanded && totalKids > 0 ? ' org-node-toggle-count' : ''}`}
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.title}`}
            title={`${isExpanded ? 'Collapse' : 'Expand'} (${totalKids})`}
            onClick={() => toggleNode(node.id)}
            disabled={searching}
          >
            {!isExpanded && totalKids > 0 && <span>{totalKids}</span>}
            <ChevronDown size={11} className={isExpanded ? 'is-open' : ''} />
          </button>
        )}
      </div>
    )
  }

  const renderOutlineBranch = (treeNode: OrgTree, depth = 0) => {
    const original = ORG_NODES[treeNode.id]
    const node = original && displayRecord(original)
    if (!node) return null
    const hasKids = Boolean(treeNode.children?.length)
    const isExpanded = searching || expanded.has(node.id)
    const isSelected = node.id === selectedId
    const isDimmed = Boolean(branchFilter && node.branch !== branchFilter && depth > 0)
    const line = holderLine(node, language)

    return (
      <div key={node.id} className="org-outline-branch flex flex-col" style={isDimmed ? { opacity: 0.42 } : undefined}>
        <div
          className={`org-outline-row${isSelected ? ' is-selected' : ''}`}
          data-branch={node.branch}
        >
          {hasKids ? (
            <button
              type="button"
              className="org-outline-toggle max-sm:min-w-8 max-sm:min-h-9"
              aria-expanded={isExpanded}
              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.title}`}
              onClick={() => toggleNode(node.id)}
              disabled={searching}
            >
              <ChevronRight size={14} className={isExpanded ? 'is-open' : ''} />
            </button>
          ) : (
            <span className="org-outline-spacer w-[22px] shrink-0" />
          )}

          <span className="org-outline-dot w-[8px] h-[8px] rounded-[50%] shrink-0 [background:var(--org-color,_var(--accent))]" />

          <button type="button" className="org-outline-btn flex-1 min-w-0 flex items-baseline justify-between gap-[.75rem] text-left max-sm:min-h-9" onClick={() => selectNode(node.id)}>
            <span className="org-outline-title inline-flex items-center flex-wrap text-type-support font-semibold text-text">
              <OfficeBadge node={node} outline />
              {language === 'ne' ? node.titleNe ?? node.title : node.title}
            </span>
            <span className="org-outline-sub text-type-caption text-text-tertiary whitespace-nowrap overflow-hidden text-ellipsis">
              {line ?? (node.kind ? organogramKind(node.kind, language) : t(branchMessage(node.branch)))}
              {hasKids ? ` · ${treeNode.children!.length}` : ''}
            </span>
          </button>
        </div>

        {hasKids && isExpanded && (
          <div className="org-outline-children ml-[1.05rem] pl-[.75rem] [border-left:1px_solid_var(--border-light)] flex flex-col gap-[.12rem]">
            {treeNode.children!.map(child => renderOutlineBranch(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  const connectorPaths: string[] = []
  if (layout && displayMode === 'chart') {
    for (const id of visible.order) {
      const childIds = visible.kids[id] ?? []
      if (!childIds.length) continue
      const parentPos = layout.positions.get(id)
      if (!parentPos) continue
      const px = parentPos.x + layout.shiftX
      const parentBottom = parentPos.y + layout.shiftY + env.h
      const busY = parentBottom + env.link / 2
      const slots = partitionChildren(childIds, expandableIds)
      const dropXs: number[] = []

      for (const slot of slots) {
        if (slot.kind === 'stack' && slot.hasBus) {
          const firstPos = layout.positions.get(slot.ids[0])
          const lastPos = layout.positions.get(slot.ids[slot.ids.length - 1])
          if (!firstPos) continue
          const colRight = firstPos.x + layout.shiftX + env.w / 2
          const busX = colRight + STACK_BUS_OFFSET
          const lastChildY = (lastPos ?? firstPos).y + layout.shiftY + env.h / 2
          connectorPaths.push(`M ${busX} ${busY} L ${busX} ${lastChildY}`)
          for (const childId of slot.ids) {
            const childPos = layout.positions.get(childId)
            if (!childPos) continue
            const childY = childPos.y + layout.shiftY + env.h / 2
            connectorPaths.push(`M ${busX} ${childY} L ${colRight} ${childY}`)
          }
          dropXs.push(busX)
        } else {
          const targetId = slot.kind === 'branch' ? slot.id : slot.ids[0]
          const childPos = layout.positions.get(targetId)
          if (!childPos) continue
          const cx = childPos.x + layout.shiftX
          const childTop = childPos.y + layout.shiftY
          connectorPaths.push(`M ${cx} ${busY} L ${cx} ${childTop}`)
          dropXs.push(cx)
        }
      }

      if (dropXs.length) {
        const minDropX = Math.min(px, ...dropXs)
        const maxDropX = Math.max(px, ...dropXs)
        connectorPaths.push(`M ${px} ${parentBottom} L ${px} ${busY}`)
        if (maxDropX > minDropX) {
          connectorPaths.push(`M ${minDropX} ${busY} L ${maxDropX} ${busY}`)
        }
      }
    }
  }

  return (
    <section className="org-root" data-view={view} ref={rootRef} aria-label={t({en:"Interactive organogram of Nepal's government",ne:"नेपाल सरकारको अन्तरक्रियात्मक संगठन संरचना"})}>
      <div className="org-toolbar flex flex-wrap items-center gap-[.55rem_.75rem] max-sm:gap-2! max-sm:mb-2.5 max-sm:[&>div>button]:flex-1 max-sm:[&>div>button]:justify-center max-sm:[&>div>button]:px-1!">
        <button type="button" className="hidden max-sm:inline-flex max-sm:items-center max-sm:gap-1.5 max-sm:min-h-9 max-sm:px-3 max-sm:rounded-lg max-sm:border max-sm:border-border max-sm:text-xs max-sm:font-semibold max-sm:text-text-secondary max-sm:aria-expanded:bg-accent-light max-sm:aria-expanded:text-accent max-sm:aria-expanded:border-accent" aria-expanded={mobileOptions}
          onClick={() => setMobileOptions(open => !open)}>
          <SlidersHorizontal size={15} aria-hidden />
          {t({en:'Options',ne:'विकल्प'})}{branchFilter && ' (1)'}
        </button>
        <div className={`org-view-switch max-sm:basis-full ${mobileOptions ? "" : "max-sm:hidden!"}`} role="group" aria-label={t({en:"Organogram view",ne:"संगठन संरचना दृश्य"})}>
          {(Object.keys(ORG_VIEWS) as ViewKey[]).map(key => (
            <button
              key={key}
              type="button"
              className={view === key ? 'is-active' : ''}
              aria-pressed={view === key}
              onClick={() => switchView(key)}
            >
              {t({en:ORG_VIEWS[key].label,ne:key==='branch'?'तीन अङ्ग':'तहअनुसार'})}
            </button>
          ))}
        </div>

        <div className="org-view-switch max-sm:-order-1 max-sm:flex-1" role="group" aria-label={t({en:"Display mode",ne:"दृश्य प्रकार"})}>
          <button
            type="button"
            className={displayMode === 'chart' ? 'is-active' : ''}
            aria-pressed={displayMode === 'chart'}
            onClick={() => setDisplayMode('chart')}
          >
            <Network size={13} /> {t({en:'Chart',ne:'चार्ट'})}
          </button>
          <button
            type="button"
            className={displayMode === 'outline' ? 'is-active' : ''}
            aria-pressed={displayMode === 'outline'}
            onClick={() => setDisplayMode('outline')}
          >
            <ListTree size={13} /> {t({en:'Outline',ne:'रूपरेखा'})}
          </button>
        </div>

        <label className="org-search max-sm:-order-2! max-sm:py-1.5!">
          <Search size={15} />
          <input
            type="search" className="max-sm:text-base! max-sm:truncate max-sm:placeholder:text-xs"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={t({en:"Find ministry, agency, court, province, or holder…",ne:"मन्त्रालय, निकाय, अदालत, प्रदेश वा पदाधिकारी खोज्नुहोस्…"})}
            aria-label={t({en:"Search offices and holders",ne:"कार्यालय र पदाधिकारी खोज्नुहोस्"})}
          />
          {query && (
            <button type="button" className="org-search-clear max-sm:size-6!" aria-label={t({en:"Clear search",ne:"खोजी हटाउनुहोस्"})} onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </label>

        <div className={`org-view-switch org-language-switch max-sm:basis-full ${mobileOptions ? "" : "max-sm:hidden!"}`} role="group" aria-label={t({en:"Organogram language",ne:"संगठन संरचनाको भाषा"})}>
          <button type="button" className={language === 'en' ? 'is-active' : ''} aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
            English
          </button>
          <button type="button" className={language === 'ne' ? 'is-active' : ''} aria-pressed={language === 'ne'} onClick={() => setLanguage('ne')}>
            नेपाली
          </button>
        </div>

        <div className={`org-toolbar-actions max-sm:basis-full ${mobileOptions ? "" : "max-sm:hidden!"}`} role="group" aria-label={t({en:"Expand chart to level",ne:"तहसम्म संरचना विस्तार गर्नुहोस्"})}>
          <span className="org-toolbar-label text-text-tertiary text-type-caption font-bold tracking-[.08em] uppercase mr-[.1rem] max-[640.01px]:[flex-basis:100%] max-sm:basis-auto!">{t({en:"Depth",ne:"तह"})}</span>
          {levelSets.map(({ level, set }) => (
            <button
              key={level}
              type="button"
              className={sameSet(expanded, set) ? 'is-active' : ''}
              aria-pressed={sameSet(expanded, set)}
              disabled={searching}
              onClick={() => {
                actionRef.current = { type: 'reset' }
                setExpanded(new Set(set))
              }}
            >
              L{level}
            </button>
          ))}
          <button
            type="button"
            className={sameSet(expanded, allExpanded) ? 'is-active' : ''}
            aria-pressed={sameSet(expanded, allExpanded)}
            disabled={searching}
            onClick={() => {
              actionRef.current = { type: 'reset' }
              setExpanded(new Set(allExpanded))
            }}
          >
            {t({en:'All',ne:'सबै'})}
          </button>
        </div>
      </div>

      <div className={`org-legend max-sm:mt-0! max-sm:gap-1! ${mobileOptions ? "" : "max-sm:hidden!"}`} aria-label={t({en:"Filter by branch",ne:"अङ्गअनुसार फिल्टर"})}>
        {BRANCH_ORDER.map(branch => {
          const active = branchFilter === branch
          return (
            <button
              key={branch}
              type="button"
              className={`org-legend-btn max-sm:min-h-8${active ? ' is-active' : ''}`}
              data-branch={branch}
              aria-pressed={active}
              onClick={() => setBranchFilter(current => (current === branch ? null : branch))}
            >
              <i />
              {t(branchMessage(branch))}
            </button>
          )
        })}
        <span className="org-legend-hint max-sm:hidden!">
          {searching
            ? `${matches.size} ${matches.size === 1 ? 'match' : 'matches'} in ${ORG_VIEWS[view].label.toLowerCase()}`
            : `${totalInView} bodies · Click a box to inspect or drag to pan`}
        </span>
      </div>

      {displayMode === 'chart' ? (
        <div className="org-canvas-wrap relative">
          {layout && zoom * layout.stageHeight < 360 && (
            <p className="pointer-events-none absolute inset-x-0 top-3 z-10 mx-auto hidden w-fit rounded-full bg-bg-elevated/90 px-3 py-1 text-xs text-text-secondary max-sm:block">
              Pinch to zoom · Drag to move
            </p>
          )}
          <div
            className={`org-canvas max-sm:grid max-sm:grid-cols-[100%] max-sm:grid-rows-[100%] max-sm:touch-none max-sm:select-none max-sm:[overflow-anchor:none]${isPanning ? ' is-panning' : ''}`}
            ref={canvasRef}
            onTouchStart={startGesture}
            onTouchEnd={startGesture}
            onTouchCancel={() => { gesture.current = null }}
            onTouchMove={moveGesture}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
          >
            {searching && matches.size === 0 ? (
              <div className="org-empty">
                <Search size={20} />
                <strong>No office or holder matches &ldquo;{query.trim()}&rdquo;</strong>
                <p>{t({en:"Try a ministry, court, province, commission, or a name such as Paudel, Shah or Sharma.",ne:"मन्त्रालय, अदालत, प्रदेश, आयोग वा पदाधिकारीको नाम खोज्नुहोस्।"})}</p>
                <button type="button" className="org-empty-clear" onClick={() => setQuery('')}>
                  Clear search
                </button>
              </div>
            ) : layout ? (
              <div className="max-sm:overflow-clip max-sm:m-auto"
                style={{
                  width: layout.stageWidth * zoom,
                  height: layout.stageHeight * zoom,
                  position: 'relative',
                }}
              >
                <div
                  className="org-stage relative"
                  style={{
                    width: layout.stageWidth,
                    height: layout.stageHeight,
                    transform: `scale(${zoom})`,
                    transformOrigin: '0 0',
                  }}
                >
                  <svg
                    className="org-connectors"
                    width={layout.stageWidth}
                    height={layout.stageHeight}
                    aria-hidden="true"
                  >
                    {connectorPaths.map((d, index) => (
                      <path key={index} d={d} />
                    ))}
                  </svg>
                  {visible.order.map(id => renderNode(id))}
                </div>
              </div>
            ) : null}
          </div>

          {layout && !(searching && matches.size === 0) && (
            <div className="org-zoom-dock max-sm:right-1/2! max-sm:translate-x-1/2 max-sm:[&>button]:min-w-8! max-sm:[&>button]:h-8!" role="group" aria-label={t({en:"Chart zoom controls",ne:"चार्ट जुम नियन्त्रण"})}>
              <button
                type="button"
                aria-label={t({en:"Zoom out",ne:"सानो बनाउनुहोस्"})}
                title={t({en:"Zoom out",ne:"सानो बनाउनुहोस्"})}
                disabled={zoom <= minZoom}
                onClick={() => setZoom(z => Math.max(minZoom, Math.round((z - 0.15) * 100) / 100))}
              >
                <Minus size={13} />
              </button>
              <button type="button" onClick={() => setZoom(1)} title={t({en:"Reset zoom to 100%",ne:"जुम १००% मा फर्काउनुहोस्"})}>
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                aria-label={t({en:"Zoom in",ne:"ठूलो बनाउनुहोस्"})}
                title={t({en:"Zoom in",ne:"ठूलो बनाउनुहोस्"})}
                disabled={zoom >= maxZoom}
                onClick={() => setZoom(z => Math.min(maxZoom, Math.round((z + 0.15) * 100) / 100))}
              >
                <Plus size={13} />
              </button>
              <span className="org-zoom-sep w-[1px] h-[16px] bg-border-light [margin-inline:2px]" />
              <button type="button" onClick={fitToScreen} title={t({en:"Fit chart to width",ne:"चार्ट चौडाइमा मिलाउनुहोस्"})} aria-label={t({en:"Fit chart to width",ne:"चार्ट चौडाइमा मिलाउनुहोस्"})}>
                <Maximize2 size={13} />
              </button>
              {zoom !== 1 && (
                <button type="button" onClick={() => setZoom(1)} title={t({en:"Reset zoom",ne:"जुम रिसेट"})} aria-label={t({en:"Reset zoom",ne:"जुम रिसेट"})}>
                  <RotateCcw size={12} />
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="org-outline [border:1px_solid_var(--border-light)] rounded-[14px] bg-elevated [box-shadow:var(--shadow-sm)] [padding:.65rem_.85rem] flex flex-col gap-[.2rem]">
          {searching && matches.size === 0 ? (
            <div className="org-empty">
              <Search size={20} />
              <strong>No office or holder matches &ldquo;{query.trim()}&rdquo;</strong>
              <p>{t({en:"Try a ministry, court, province, commission, or a name such as Paudel, Shah or Sharma.",ne:"मन्त्रालय, अदालत, प्रदेश, आयोग वा पदाधिकारीको नाम खोज्नुहोस्।"})}</p>
              <button type="button" className="org-empty-clear" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          ) : (
            displayTree.map(rootNode => renderOutlineBranch(rootNode, 0))
          )}
        </div>
      )}

      <div
        className={`org-modal-backdrop${modalOpen ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setModalOpen(false)}
      />

      <div
        className={`org-modal${modalOpen ? ' is-open' : ''}`}
        data-branch={selected.branch}
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${selected.title}`}
        aria-hidden={!modalOpen}
      >
        <button type="button" className="org-modal-close" aria-label={t({en:"Close details",ne:"विवरण बन्द गर्नुहोस्"})} onClick={() => setModalOpen(false)}>
          <X size={17} />
        </button>

        <div className="org-modal-head flex-none [padding:1.15rem_1.35rem_.95rem] [border-bottom:1px_solid_var(--border-light)] [background:linear-gradient(165deg,_color-mix(in_srgb,_var(--org-bg)_52%,_var(--bg-elevated)),_var(--bg-elevated)_78%)] max-[640.01px]:[padding:1rem_1.05rem_.85rem]">
          {selectedPath.length > 1 && (
            <nav className="org-modal-crumbs" aria-label={t({en:"Chain of command",ne:"पदसोपान"})}>
              {selectedPath.slice(0, -1).map((ancestor, idx) => (
                <span key={ancestor.id} className="org-modal-crumb-item inline-flex items-center gap-[.18rem]">
                  {idx > 0 && <ChevronRight size={11} className="org-modal-crumb-sep text-text-tertiary opacity-[.75] flex-none" />}
                  <button type="button" onClick={() => revealAndFocusNode(ancestor.id)}>
                    {language === 'ne' ? ancestor.titleNe ?? ancestor.title : ancestor.title}
                  </button>
                </span>
              ))}
            </nav>
          )}

          <div className="org-panel-kicker flex flex-wrap gap-[.3rem] pr-[2.2rem]">
            <span className="org-chip" data-branch={selected.branch}>
              <SelectedIcon size={12} />
              {t(branchMessage(selected.branch))}
            </span>
            {selected.rank !== undefined && (
              <span className="org-chip" data-branch={selected.branch}>
                {t({en:"Level {rank}",ne:"तह {rank}"},{rank:selected.rank})}
              </span>
            )}
            <span className="org-chip org-chip-tier">
              {organogramNodeKind(selectedRaw, language)}
            </span>
          </div>

          <h2>{language === 'ne' ? selected.titleNe ?? selected.title : selected.title}</h2>

          <div className="org-modal-actions flex flex-wrap items-center gap-[.4rem] mt-[.7rem]">
            <button
              type="button"
              className="org-modal-action-btn"
              onClick={() => revealAndFocusNode(selected.id, true)}
            >
              <Network size={12} />
              {t({en:"Locate on chart",ne:"चार्टमा देखाउनुहोस्"})}
            </button>
            {expandableIds.has(selected.id) && !searching && (
              <button
                type="button"
                className="org-modal-action-btn"
                onClick={() => toggleNode(selected.id)}
              >
                <ChevronDown size={12} className={expanded.has(selected.id) ? 'is-open' : ''} />
                {expanded.has(selected.id)
                  ? t({en:"Collapse branch",ne:"शाखा खुम्च्याउनुहोस्"})
                  : `Expand (${directChildCounts[selected.id] ?? 0})`}
              </button>
            )}
          </div>
        </div>

        <div className="org-modal-scroll flex-1 min-h-0 overflow-auto [padding:1rem_1.35rem_1.4rem] [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] max-[640.01px]:[padding:.9rem_1.05rem_1.5rem]" ref={modalScrollRef}>
          <p className="org-panel-summary m-0 text-text-secondary text-type-support leading-[1.65]">{selected.summary}</p>
          {protocol && (
            <div className="mb-3 rounded-lg border border-border-light p-3 text-xs leading-relaxed text-text-secondary">
              <a className="font-semibold text-accent underline underline-offset-2" href={PROTOCOL_URL} target="_blank" rel="noreferrer">
                P{protocol.order} · {protocol.office} · Order of precedence
              </a>
              <p className="mt-1">{t({en:"Protocol order determines ceremonial placement. It gives no authority over another office, its staff or its budget.",ne:"मर्यादाक्रमले औपचारिक स्थान निर्धारण गर्छ। यसले अन्य कार्यालय, कर्मचारी वा बजेटमाथि अधिकार दिँदैन।"})}</p>
            </div>
          )}

          {(selected.id === 'ministry-home' || selectedRaw.title === 'Nepal Police Headquarters') && (
            <Link href="/leadership/organogram/nepal-police" data-institution-chart="nepal-police" className="org-back">
              {t({en:"Nepal Police organogram",ne:"नेपाल प्रहरीको संगठन संरचना"})} <ArrowRight size={13} aria-hidden />
            </Link>
          )}
          {(selected.id === 'ministry-defence' || selected.id === 'president' || selected.id.startsWith('ministry-defence-nepali-army') || selected.id === 'army-hq') && (
            <Link href="/leadership/organogram/nepal-army" data-institution-chart="nepal-army" className="org-back">
              {t({en:"Nepal Army organogram",ne:"नेपाली सेनाको संगठन संरचना"})} <ArrowRight size={13} aria-hidden />
            </Link>
          )}

          {selected.article && (
            <p className="org-panel-article">
              <BookOpen size={14} />
              <ConstitutionCitation citation={selectedRaw.article ?? selected.article} locale={language} displayLabel={selected.article} />
            </p>
          )}

          {(selected.address || selected.website) && (
            <div className="org-panel-meta">
              {selected.address && (
                <span>
                  <MapPin size={13} />
                  {selected.address}
                </span>
              )}
              {selected.website && (
                <a href={selected.website} target="_blank" rel="noreferrer">
                  <Globe size={13} />
                  {selected.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>
          )}

          {selected.stats && selected.stats.length > 0 && (
            <div className="org-panel-stats">
              {selected.stats.map(stat => (
                <div key={stat.label}>
                  <small>{stat.label}</small>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>
          )}

          {selectedSnapshots && (
            <div className="org-panel-block">
              <h3>
                {t({en:"Composition snapshot",ne:"संरचनाको विवरण"})}<span>{t({en:"As of {date}",ne:"{date} सम्म"},{date:NEPAL_LEADERSHIP.snapshotDate})}</span>
              </h3>
              <div className="org-snap-stack grid gap-[.6rem]">
                {selectedSnapshots.map(snap => (
                  <SeatSnapshot key={snap.title} snap={snap} />
                ))}
              </div>
            </div>
          )}

          {selectedCabinet && (
            <div className="org-panel-block">
              <h3>
                {selected.id === 'pm' ? t({en:"Prime Minister",ne:"प्रधानमन्त्री"}) : t({en:"Cabinet head",ne:"मन्त्रिपरिषद् प्रमुख"})}
                <span>OPMCM · {NEPAL_CABINET.asOf}</span>
              </h3>
              <Link href={`/leadership/${selectedCabinet.leaderId}`} className="org-cabinet-card">
                {selectedCabinet.photo && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={selectedCabinet.photo} alt={selectedCabinet.name} className="org-cabinet-photo w-[46px] h-[54px] rounded-[8px] [object-fit:cover] flex-none [border:1px_solid_var(--border)]" />
                )}
                <div className="org-cabinet-copy">
                  <strong>{selectedCabinet.name}</strong>
                  <span>
                    {selected.id === 'ministry-defence'
                      ? t({en:"Minister of Defence (held by PM)",ne:"रक्षा मन्त्री (प्रधानमन्त्रीद्वारा सम्हालिएको)"})
                      : selectedCabinet.portfolio}
                  </span>
                  <small>
                    {[
                      selectedCabinet.seatType && selectedCabinet.area
                        ? `${selectedCabinet.seatType} · ${selectedCabinet.area}`
                        : null,
                      selectedCabinet.party,
                      `Since ${selectedCabinet.tookOffice}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                <ArrowRight size={14} className="org-holder-arrow flex-none text-text-tertiary mt-[.18rem] [transition:transform_.15s_ease,_color_.15s_ease]" />
              </Link>
              {(selected.id === 'pm' || selected.id === 'council-of-ministers') && (
                <div className="org-cabinet-roster grid [grid-template-columns:repeat(auto-fill,_minmax(175px,_1fr))] gap-[.32rem] mt-[.55rem] max-h-[210px] overflow-auto pr-[.2rem] [scrollbar-width:thin]">
                  {NEPAL_CABINET.ministers.map(minister => (
                    <button
                      key={minister.leaderId}
                      type="button"
                      className="org-cabinet-mini"
                      onClick={() =>
                        revealAndFocusNode(
                          getMinistryNodeId(minister.portfolio.replace(/^Minister of /, 'Ministry of ')),
                        )
                      }
                      title={`${minister.name} — ${minister.portfolio}`}
                    >
                      {minister.photo && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={minister.photo} alt="" />
                      )}
                      <span>
                        <b>{minister.name}</b>
                        <small>{minister.portfolio.replace(/^Minister of /, '')}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!selectedCabinet && selected.holders && selected.holders.length > 0 && (
            <div className="org-panel-block">
              <h3>
                {selected.id === 'provincial-government'
                  ? t({en:'Current office holders',ne:'वर्तमान पदाधिकारीहरू'})
                  : selected.holders.length === 1
                    ? t({en:'Current holder',ne:'वर्तमान पदाधिकारी'})
                    : t({en:'Current holders',ne:'वर्तमान पदाधिकारीहरू'})}
                <span>{selected.holders.length}</span>
              </h3>
              <div className={`org-holder-list${selected.holders.length > 6 ? ' is-long' : ''}`}>
                {selected.holders.map((holder, index) => {
                  const content = (
                    <>
                      <span className="org-holder-index flex-none [color:var(--org-color)] text-type-caption [font-weight:750] tabular-nums mt-[.14rem]">{String(index + 1).padStart(2, '0')}</span>
                      <span className="org-holder-text">
                        <strong>{holder.name}</strong>
                        {holder.role && <small>{holder.role}</small>}
                      </span>
                      {holder.href && <ArrowRight size={13} className="org-holder-arrow flex-none text-text-tertiary mt-[.18rem] [transition:transform_.15s_ease,_color_.15s_ease]" />}
                    </>
                  )
                  return holder.href ? (
                    <Link key={`${holder.name}-${index}`} href={holder.href} className="org-holder-row">
                      {content}
                    </Link>
                  ) : (
                    <div key={`${holder.name}-${index}`} className="org-holder-row">
                      {content}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {selected.services && selected.services.length > 0 && (
            <div className="org-panel-block">
              <h3>
                {t({en:"Services and functions",ne:"सेवा तथा कार्यहरू"})}<span>{selected.services.length}</span>
              </h3>
              <div className="org-service-tags">
                {selected.services.map(service => (
                  <span key={service}>{service}</span>
                ))}
              </div>
            </div>
          )}

          {selected.duties && selected.duties.length > 0 && (
            <div className="org-panel-block">
              <h3>{t({en:"What this office does",ne:"यस कार्यालयको काम"})}</h3>
              <ul className="org-duty-list">
                {selected.duties.map(duty => (
                  <li key={duty}>
                    <Check size={13} />
                    <span>{duty}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selectedChildren.length > 0 && (
            <div className="org-panel-block">
              <h3>
                {selected.id === 'federal-executive' ? t({en:"Constitutional offices",ne:"संवैधानिक कार्यालयहरू"}) : t({en:"Connected in this view",ne:"यस दृश्यमा जोडिएका निकायहरू"})}
                <span>{selectedChildren.length}</span>
              </h3>
              <div className={`org-child-list${selectedChildren.length >= 4 ? ' is-grid' : ''}`}>
                {selectedChildren.map(child => {
                  const subCount = directChildCounts[child.id] ?? 0
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => revealAndFocusNode(child.id)}
                      data-branch={child.branch}
                    >
                      <i />
                      <span className="org-child-copy">
                        <strong>{language === 'ne' ? child.titleNe ?? child.title : child.title}</strong>
                        {(child.kind || subCount > 0) && (
                          <small>
                            {child.rank !== undefined ? `${child.rank} · ` : ''}
                            {child.id === 'president' ? t({en:'Head of state · Art. 61',ne:'राष्ट्रप्रमुख · धारा ६१'})
                              : child.id === 'vice-president' ? t({en:'Acts during absence or vacancy · Art. 67',ne:'अनुपस्थिति वा पद रिक्त हुँदा कार्यभार · धारा ६७'})
                              : child.id === 'pm' ? t({en:'Appointed by the President · Art. 76',ne:'राष्ट्रपतिद्वारा नियुक्त · धारा ७६'})
                              : child.kind ? organogramKind(child.kind, language) : organogramNodeKind(child, language)}
                            {subCount > 0 ? ` · ${subCount}` : ''}
                          </small>
                        )}
                      </span>
                      <ArrowRight size={13} />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {selected.links && selected.links.length > 0 && (
            <div className="org-panel-block">
              <h3>{t({en:"Explore on Drishti",ne:"दृष्टिमा थप हेर्नुहोस्"})}</h3>
              <div className="org-panel-links">
                {selected.links.map(link => {
                  const external = link.href.startsWith('http')
                  return external ? (
                    <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                      {link.label}
                      <ExternalLink size={13} />
                    </a>
                  ) : (
                    <Link key={link.href} href={link.href}>
                      {link.label}
                      <ArrowRight size={13} />
                    </Link>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
