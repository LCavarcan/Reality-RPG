import type { InventoryItem, LedgerEntry, Quest, QuestCompletion } from '../data/schema'
import { ACHIEVEMENTS } from './achievements'
import { ATTRIBUTE_IDS, type AttributeId } from './attributes'
import { addDays, dayKey, parseDay, type DayKey } from './days'
import { levelFromXp } from './leveling'
import { completionId } from './quests'
import { periodKey } from './recurrence'

export const RANGES = { semana: '7 dias', mes: '30 dias', trimestre: '13 semanas', ano: '12 meses' } as const
export type RangeId = keyof typeof RANGES

export interface Bucket {
  from: DayKey
  to: DayKey
  /** Curto, para o eixo. */
  label: string
  /** Completo, para a leitura do valor. */
  title: string
}

const shortDate = (day: DayKey) => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`
const named = (day: DayKey, options: Intl.DateTimeFormatOptions) => parseDay(day).toLocaleDateString('pt-BR', options).replace('.', '')

export function bucketsFor(range: RangeId, today: DayKey): Bucket[] {
  if (range === 'ano') {
    const now = parseDay(today)
    return Array.from({ length: 12 }, (_, i) => {
      const first = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1, 12)
      const from = dayKey(first)
      const last = dayKey(new Date(first.getFullYear(), first.getMonth() + 1, 0, 12))
      return { from, to: last < today ? last : today, label: named(from, { month: 'short' }), title: named(from, { month: 'long', year: 'numeric' }) }
    })
  }
  if (range === 'trimestre') {
    return Array.from({ length: 13 }, (_, i) => {
      const to = addDays(today, -7 * (12 - i))
      const from = addDays(to, -6)
      return { from, to, label: shortDate(to), title: `${shortDate(from)} a ${shortDate(to)}` }
    })
  }
  const count = range === 'semana' ? 7 : 30
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1)
    return {
      from: day, to: day,
      label: range === 'semana' ? named(day, { weekday: 'short' }) : shortDate(day),
      title: day === today ? 'Hoje' : named(day, { weekday: 'long', day: 'numeric', month: 'numeric' }),
    }
  })
}

export interface BucketStats extends Bucket {
  xp: number
  quests: number
  /** Nível com fração ao fim do intervalo, ex.: 7,5. */
  level: number
  /** XP acumulado por atributo ao fim do intervalo. */
  attributes: Record<AttributeId, number>
}
export interface Evolution {
  buckets: BucketStats[]
  xp: number
  quests: number
  gained: Record<AttributeId, number>
}

const zero = (): Record<AttributeId, number> => ({ int: 0, vit: 0, dis: 0, cri: 0, soc: 0, ind: 0 })

export function computeEvolution(ledger: LedgerEntry[], completions: QuestCompletion[], range: RangeId, today: DayKey): Evolution {
  const buckets = bucketsFor(range, today).map((b) => ({ ...b, xp: 0, quests: 0, gained: zero() }))
  const first = buckets[0]!.from
  let totalXp = 0
  const running = zero()
  const find = (day: DayKey) => buckets.find((b) => day <= b.to && day >= b.from)
  for (const entry of ledger) {
    if (entry.day < first) {
      totalXp += entry.xp
      for (const id of ATTRIBUTE_IDS) running[id] += entry.attributes[id] ?? 0
      continue
    }
    const bucket = find(entry.day)
    if (!bucket) continue
    bucket.xp += entry.xp
    for (const id of ATTRIBUTE_IDS) bucket.gained[id] += entry.attributes[id] ?? 0
  }
  for (const c of completions) {
    const bucket = c.day >= first ? find(c.day) : undefined
    if (bucket) bucket.quests += 1
  }
  const gained = zero()
  const stats = buckets.map(({ gained: part, ...bucket }) => {
    totalXp += bucket.xp
    for (const id of ATTRIBUTE_IDS) {
      running[id] += part[id]
      gained[id] += part[id]
    }
    const { level, progress } = levelFromXp(totalXp)
    return { ...bucket, level: level + progress, attributes: { ...running } }
  })
  return { buckets: stats, xp: stats.reduce((n, b) => n + b.xp, 0), quests: stats.reduce((n, b) => n + b.quests, 0), gained }
}

export interface Rate {
  done: number
  expected: number
}
export type RecurringType = 'daily' | 'weekly' | 'monthly'

/**
 * Quanto do combinado foi feito entre dois dias.
 * O período atual (hoje, esta semana, este mês) só entra depois de concluído, para não contar contra você.
 */
export function completionRates(quests: Quest[], completions: QuestCompletion[], from: DayKey, today: DayKey): Record<RecurringType, Rate> {
  const done = new Set(completions.map((c) => c.id))
  const seen = { daily: new Set<string>(), weekly: new Set<string>(), monthly: new Set<string>() }
  for (const quest of quests) {
    if (quest.type !== 'daily' && quest.type !== 'weekly' && quest.type !== 'monthly') continue
    const current = periodKey(quest.recurrence, today)
    const start = quest.startDay > from ? quest.startDay : from
    const end = quest.endDay !== null && quest.endDay < today ? quest.endDay : today
    // No dia em que foi excluída, a missão só conta se já estava feita.
    const lastPeriod = quest.status === 'archived' && quest.endDay ? periodKey(quest.recurrence, quest.endDay) : null
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const period = periodKey(quest.recurrence, day)
      if (!period) continue
      const id = completionId(quest.seriesId, period, null)
      if ((period === current || period === lastPeriod) && !done.has(id)) continue
      seen[quest.type].add(id)
    }
  }
  const rate = (ids: Set<string>): Rate => ({ expected: ids.size, done: [...ids].filter((id) => done.has(id)).length })
  return { daily: rate(seen.daily), weekly: rate(seen.weekly), monthly: rate(seen.monthly) }
}

export type HistoryKind = 'quest' | 'achievement' | 'reward'
export interface HistoryItem {
  id: string
  kind: HistoryKind
  at: number
  day: DayKey
  title: string
  xp: number
  coins: number
  /** Atributo principal, ícone da recompensa ou id da conquista. */
  icon: string
}

export function buildHistory(input: {
  completions: QuestCompletion[]
  ledger: LedgerEntry[]
  inventory: InventoryItem[]
  unlocks: Map<string, number>
  dayStartHour: number
}): HistoryItem[] {
  const main = new Map<string, AttributeId>()
  for (const entry of input.ledger) {
    if (entry.kind !== 'gain') continue
    const ids = ATTRIBUTE_IDS.filter((id) => (entry.attributes[id] ?? 0) > 0)
    if (ids[0]) main.set(entry.sourceId, ids.reduce((a, b) => (entry.attributes[b]! > entry.attributes[a]! ? b : a)))
  }
  const dayOf = (at: number) => dayKey(new Date(at), input.dayStartHour)
  return [
    ...input.completions.map((c): HistoryItem => ({ id: c.id, kind: 'quest', at: c.completedAt, day: c.day, title: c.title, xp: c.xp, coins: c.coins, icon: main.get(c.id) ?? 'int' })),
    ...input.inventory.map((i): HistoryItem => ({ id: i.id, kind: 'reward', at: i.acquiredAt, day: dayOf(i.acquiredAt), title: i.name, xp: 0, coins: -i.cost, icon: i.icon })),
    ...[...input.unlocks].flatMap(([id, at]): HistoryItem[] => {
      const achievement = ACHIEVEMENTS.find((a) => a.id === id)
      return achievement ? [{ id: `achievement:${id}`, kind: 'achievement', at, day: dayOf(at), title: achievement.name, xp: 0, coins: 0, icon: id }] : []
    }),
  ].sort((a, b) => (a.day === b.day ? b.at - a.at : a.day < b.day ? 1 : -1))
}

