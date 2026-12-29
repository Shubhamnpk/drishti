import type { EgpTender } from './egp'

const day = 86_400_000

export function tenderDeadline(t: Pick<EgpTender, 'deadline' | 'status'>, now: number) {
  const end = Date.parse(t.deadline ?? '')
  const ms = end - now
  const closed = /^(closed|expired|cancelled|canceled|awarded|withdrawn)$/i.test(t.status?.trim())
  const open = !closed && ms > 0
  const nextDay = now + ((ms - 1) % day) + 1
  const nextWindow = ms >= 30 * day ? end - 30 * day + 1 : ms >= 7 * day ? end - 7 * day + 1 : Infinity
  return {
    label: closed ? 'Closed' : !Number.isFinite(end) ? 'No deadline' : !open ? 'Expired' : null,
    days: open ? Math.ceil(ms / day) : null,
    urgent: open && ms < 7 * day,
    soon: open && ms < 30 * day,
    sortTime: open ? end : Number.MAX_SAFE_INTEGER,
    nextChange: open ? Math.min(nextDay, nextWindow) : Infinity,
  }
}
