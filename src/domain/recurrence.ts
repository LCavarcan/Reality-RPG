import { addDays, monthKey, weekdayOf, weekKey, type DayKey } from './days'

export type Recurrence =
  | { kind: 'none' }
  | { kind: 'daily'; weekdays: number[] }
  | { kind: 'weekly' }
  | { kind: 'monthly' }

/**
 * Identifica o período ao qual uma conclusão pertence.
 * Missão + período é único, o que impede XP em dobro.
 * Devolve null quando a missão não acontece naquele dia.
 */
export function periodKey(recurrence: Recurrence, day: DayKey): string | null {
  switch (recurrence.kind) {
    case 'none':
      return 'once'
    case 'daily':
      return recurrence.weekdays.includes(weekdayOf(day)) ? day : null
    case 'weekly':
      return weekKey(day)
    case 'monthly':
      return monthKey(day)
  }
}

/** Períodos esperados entre dois dias, inclusive. Base da taxa de conclusão. */
export function expectedPeriods(recurrence: Recurrence, from: DayKey, to: DayKey): string[] {
  const keys = new Set<string>()
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const key = periodKey(recurrence, day)
    if (key) keys.add(key)
  }
  return [...keys]
}
