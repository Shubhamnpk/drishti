'use client'

import { useLanguage } from '@/components/language-provider'
import { procurementNumberMessage } from '@/lib/procurement-messages'
import { BarChart } from '@/components/charts'

/** Client wrapper: BarChart is interactive, so its formatter must live client-side. */
export function ProcurementYearChart({ years }: { years: { year: string; value: number }[] }) {
  const {t} = useLanguage()
  return <BarChart data={years} height={150} color="var(--primary)" formatValue={v => t(procurementNumberMessage(v))} />
}
