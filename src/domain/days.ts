/** Dia do jogo no formato AAAA-MM-DD, sempre no fuso local. */
export type DayKey = string

const pad = (n: number) => String(n).padStart(2, '0')
const format = (d: Date): DayKey => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Meio-dia local evita saltos de horário de verão ao somar dias. */
export function parseDay(day: DayKey): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d!, 12)
}

/** Antes da hora de virada, ainda conta como o dia anterior. */
export function dayKey(at: Date, dayStartHour = 0): DayKey {
  const d = new Date(at.getFullYear(), at.getMonth(), at.getDate(), 12)
  if (at.getHours() < dayStartHour) d.setDate(d.getDate() - 1)
  return format(d)
}

export function addDays(day: DayKey, amount: number): DayKey {
  const d = parseDay(day)
  d.setDate(d.getDate() + amount)
  return format(d)
}

/** 0 = domingo. */
export const weekdayOf = (day: DayKey) => parseDay(day).getDay()

/** Semana ISO (segunda a domingo), ex.: 2026-W53. */
export function weekKey(day: DayKey): string {
  const thursday = parseDay(addDays(day, 3 - ((weekdayOf(day) + 6) % 7)))
  const year = thursday.getFullYear()
  const dayOfYear = Math.round((thursday.getTime() - new Date(year, 0, 1, 12).getTime()) / 86_400_000)
  return `${year}-W${pad(Math.floor(dayOfYear / 7) + 1)}`
}

export const monthKey = (day: DayKey) => day.slice(0, 7)
