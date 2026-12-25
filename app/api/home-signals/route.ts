import { NextResponse } from 'next/server'
import { companies, projects, slugify } from '@/lib/data'
import { fetchNepalGovUpdates } from '@/lib/nepal-gov-updates'
import { fetchBills } from '@/lib/parliament'
import type { CompanyFinancialFiling, ProjectUpdate } from '@/lib/types'

export const revalidate = 300

type Signal = {
  id: string
  title: string
  detail: string
  date: string
  href: string
  kind: 'Government update' | 'Bill' | 'Project' | 'Company'
}

function validDate(value?: string | null): number {
  if (!value) return 0
  const time = Date.parse(value)
  if (!Number.isFinite(time) || time > Date.now() + 86_400_000) return 0
  return time
}

export async function GET() {
  const [updatesResult, billsResult] = await Promise.allSettled([
    fetchNepalGovUpdates(),
    fetchBills(),
  ])

  const signals: Signal[] = []
  if (updatesResult.status === 'fulfilled') {
    for (const update of updatesResult.value.items.slice(0, 5)) {
      signals.push({
        id: `update-${update.id}`,
        title: update.title,
        detail: update.author?.departmentUnit?.name ?? update.author?.department ?? 'Government of Nepal',
        date: update.createdAt,
        href: `/news/${encodeURIComponent(update.id)}`,
        kind: 'Government update',
      })
    }
  }
  if (billsResult.status === 'fulfilled') {
    for (const bill of billsResult.value) {
      if (!bill.registeredDate) continue
      signals.push({
        id: `bill-${bill.id}`,
        title: bill.title,
        detail: `${bill.status === 'completed' ? 'Completed' : 'In progress'}${bill.currentStageLabel ? ` · ${bill.currentStageLabel}` : ''}`,
        date: bill.registeredDate,
        href: `/bills/${bill.id}`,
        kind: 'Bill',
      })
    }
  }

  for (const project of projects) {
    const update = project.updates?.reduce<ProjectUpdate | undefined>((latest, item) =>
      !latest || validDate(item.date) > validDate(latest.date) ? item : latest, undefined)
    if (update && validDate(update.date)) signals.push({
      id: `project-${slugify(project.name)}-${update.date}`,
      title: update.title,
      detail: `${project.name} · ${update.text.slice(0, 150)}${update.text.length > 150 ? '…' : ''}`,
      date: update.date,
      href: `/projects/${slugify(project.name)}`,
      kind: 'Project',
    })
  }

  for (const company of companies) {
    const filing = company.financialFilings?.reduce<CompanyFinancialFiling | undefined>((latest, item) =>
      !latest || validDate(item.publishedAt) > validDate(latest.publishedAt) ? item : latest, undefined)
    if (filing?.publishedAt && validDate(filing.publishedAt)) signals.push({
      id: `company-${slugify(company.name)}-${filing.publishedAt}`,
      title: filing.title,
      detail: `${company.name} · ${filing.period}`,
      date: filing.publishedAt,
      href: `/companies/${slugify(company.name)}`,
      kind: 'Company',
    })
  }

  const newest = (items: Signal[], count: number) => items
    .sort((a, b) => validDate(b.date) - validDate(a.date))
    .slice(0, count)
  const highlights = [
    ...newest(signals.filter(item => item.kind === 'Government update'), 2),
    ...newest(signals.filter(item => item.kind === 'Bill'), 1),
    ...newest(signals.filter(item => item.kind === 'Project' || item.kind === 'Company'), 2),
  ].sort((a, b) => validDate(b.date) - validDate(a.date))

  return NextResponse.json({ signals: highlights, checkedAt: new Date().toISOString() })
}
