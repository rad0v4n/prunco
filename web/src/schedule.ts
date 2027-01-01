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

// Start day of the schedule period that contains `today` (the upcoming first occurrence before the schedule begins).
export function periodStart(c: Pick<Contract, 'startDate' | 'delay' | 'every'>, today: number): number {
  const first = toDayNumber(c.startDate) + c.delay
  if (today < first) return first
  const every = Math.max(1, c.every)
  return first + Math.floor((today - first) / every) * every
}

// A contract is done when it was checked during the current period; the check lapses when the next period starts.
export const isDone = (c: Contract, today: number) => c.doneFor !== undefined && c.doneFor === periodStart(c, today)

// Next occurrence that still needs doing: a done contract skips to the start of the following period.
export function nextOpen(c: Contract, today: number): number {
  if (!isDone(c, today)) return nextDue(c, today)
  const first = toDayNumber(c.startDate) + c.delay
  return today < first ? first : periodStart(c, today) + Math.max(1, c.every)
}

export const daysUntilNext = (c: Contract, today: number) => nextOpen(c, today) - today

export function sortContracts(cs: Contract[], today: number): Contract[] {
  return [...cs].sort((a, b) => nextOpen(a, today) - nextOpen(b, today) || a.ticker.localeCompare(b.ticker))
}

// Contracts still to do and contracts already done for the current period, each sorted by next occurrence.
export function splitContracts(cs: Contract[], today: number) {
  const sorted = sortContracts(cs, today)
  return { active: sorted.filter((c) => !isDone(c, today)), done: sorted.filter((c) => isDone(c, today)) }
}

export const formatDue = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days}d`)
