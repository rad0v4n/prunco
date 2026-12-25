import type { Contract } from './types'

const DAY = 86_400_000

export const toDayNumber = (d: Date | string) => {
  const s = typeof d === 'string' ? d : d.toISOString().slice(0, 10)
  return Math.floor(Date.parse(s.slice(0, 10) + 'T00:00:00Z') / DAY)
}

// Day number of the next occurrence on or after `today`; contracts renew forever.
// `delay` may be negative: the schedule is anchored `delay` days after startDate (the day of the last create/edit).
export function nextDue(c: Pick<Contract, 'startDate' | 'delay' | 'every'>, today: number): number {
  const first = toDayNumber(c.startDate) + c.delay
  if (today <= first) return first
  const every = Math.max(1, c.every)
  return first + Math.ceil((today - first) / every) * every
}

export const daysUntilNext = (c: Contract, today: number) => nextDue(c, today) - today

export function sortContracts(cs: Contract[], today: number): Contract[] {
  return [...cs].sort((a, b) => nextDue(a, today) - nextDue(b, today) || a.ticker.localeCompare(b.ticker))
}

export const formatDue = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days}d`)
