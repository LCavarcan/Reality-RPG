import { addDays, weekdayOf, type DayKey } from './days'

/**
 * Dias ativos seguidos. Dias de descanso pausam a sequência em vez de quebrá-la,
 * e o dia atual só passa a contar depois da primeira atividade.
 */
export function currentStreak(activeDays: Iterable<DayKey>, today: DayKey, restWeekdays: number[] = []): number {
  const active = new Set(activeDays)
  if (active.size === 0) return 0
  const first = [...active].reduce((a, b) => (a < b ? a : b))
  let count = 0
  for (let day = today; day >= first; day = addDays(day, -1)) {
    if (active.has(day)) count += 1
    else if (day !== today && !restWeekdays.includes(weekdayOf(day))) break
  }
  return count
}
