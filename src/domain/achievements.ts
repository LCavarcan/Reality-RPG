import type { InventoryItem, LedgerEntry, Quest, QuestCompletion } from '../data/schema'
import { ATTRIBUTE_IDS, type AttributeId } from './attributes'
import { addDays, type DayKey } from './days'
import { levelFromXp } from './leveling'
import { computeTotals } from './progress'
import { completionId, viewQuest } from './quests'
import { periodKey } from './recurrence'
import { bestStreak } from './streak'

export const RARITIES = {
  common: { label: 'Comum', color: '#a99aa6' },
  rare: { label: 'Rara', color: '#5b8def' },
  epic: { label: 'Épica', color: '#b58cf5' },
  legendary: { label: 'Lendária', color: '#e9b949' },
} as const
export type Rarity = keyof typeof RARITIES

export interface AchievementStats {
  quests: number
  level: number
  bestStreak: number
  attributeXp: Record<AttributeId, number>
  attributesTouched: number
  epicsDone: number
  hardWins: number
  bestSkillLevel: number
  skillsStarted: number
  coinsEarned: number
  redeemed: number
  fullDays: number
  balancedDays: number
  early: number
  late: number
  comebacks: number
}

export interface Achievement {
  id: string
  name: string
  description: string
  rarity: Rarity
  icon: AttributeId | 'flag' | 'flame' | 'check' | 'castle' | 'star' | 'swords' | 'sparkles' | 'gift' | 'coins' | 'sunrise' | 'moon' | 'sprout' | 'scale'
  /** Só revela nome e condição depois de desbloqueada. */
  hidden?: boolean
  goal: number
  value: (stats: AchievementStats) => number
}

const MASTERY_XP = 2500
const FULL_DAY_MIN_QUESTS = 3
const COMEBACK_DAYS = 7

const mastery = (attribute: AttributeId, name: string, label: string): Achievement => ({
  id: `mastery-${attribute}`, name, description: `Some 2.500 XP em ${label}`, rarity: 'epic', icon: attribute,
  goal: MASTERY_XP, value: (s) => s.attributeXp[attribute],
})

/** Os ids ficam gravados nos dados: nunca os altere. */
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-step', name: 'Primeiro passo', description: 'Conclua a primeira missão', rarity: 'common', icon: 'flag', goal: 1, value: (s) => s.quests },
  { id: 'quests-10', name: 'Pegando o ritmo', description: 'Conclua 10 missões', rarity: 'common', icon: 'check', goal: 10, value: (s) => s.quests },
  { id: 'full-day', name: 'Dia completo', description: 'Conclua todas as diárias de um dia, com pelo menos três', rarity: 'common', icon: 'check', goal: 1, value: (s) => s.fullDays },
  { id: 'level-5', name: 'Primeiras léguas', description: 'Alcance o nível 5', rarity: 'common', icon: 'castle', goal: 5, value: (s) => s.level },
  { id: 'skills-5', name: 'Mente curiosa', description: 'Comece 5 habilidades', rarity: 'common', icon: 'sparkles', goal: 5, value: (s) => s.skillsStarted },
  { id: 'first-reward', name: 'Merecido', description: 'Resgate a primeira recompensa', rarity: 'common', icon: 'gift', goal: 1, value: (s) => s.redeemed },
  { id: 'streak-7', name: 'Consistência', description: 'Complete missões em 7 dias seguidos', rarity: 'rare', icon: 'flame', goal: 7, value: (s) => s.bestStreak },
  { id: 'explorer', name: 'Explorador', description: 'Ganhe XP nos 6 atributos', rarity: 'rare', icon: 'ind', goal: 6, value: (s) => s.attributesTouched },
  { id: 'quests-50', name: 'Estrada longa', description: 'Conclua 50 missões', rarity: 'rare', icon: 'flag', goal: 50, value: (s) => s.quests },
  { id: 'level-10', name: 'Novo capítulo', description: 'Alcance o nível 10', rarity: 'rare', icon: 'castle', goal: 10, value: (s) => s.level },
  { id: 'hard-win', name: 'Grande feito', description: 'Conclua uma missão Épica ou Lendária', rarity: 'rare', icon: 'swords', goal: 1, value: (s) => s.hardWins },
  { id: 'skill-5', name: 'Especialista', description: 'Leve uma habilidade ao nível 5', rarity: 'rare', icon: 'star', goal: 5, value: (s) => s.bestSkillLevel },
  { id: 'coins-1000', name: 'Tesouro', description: 'Ganhe 1.000 moedas no total', rarity: 'rare', icon: 'coins', goal: 1000, value: (s) => s.coinsEarned },
  { id: 'creator', name: 'Criador', description: 'Conclua um grande objetivo', rarity: 'epic', icon: 'cri', goal: 1, value: (s) => s.epicsDone },
  { id: 'streak-30', name: 'Chama constante', description: 'Complete missões em 30 dias seguidos', rarity: 'epic', icon: 'flame', goal: 30, value: (s) => s.bestStreak },
  { id: 'quests-250', name: 'Mil histórias', description: 'Conclua 250 missões', rarity: 'epic', icon: 'flag', goal: 250, value: (s) => s.quests },
  mastery('int', 'Intelectual', 'Inteligência'),
  mastery('vit', 'Corpo em movimento', 'Vitalidade'),
  mastery('dis', 'Vontade de ferro', 'Disciplina'),
  mastery('cri', 'Alma criativa', 'Criatividade'),
  mastery('soc', 'Laços fortes', 'Social'),
  mastery('ind', 'Asas próprias', 'Independência'),
  { id: 'level-25', name: 'Lendário', description: 'Alcance o nível 25', rarity: 'legendary', icon: 'star', goal: 25, value: (s) => s.level },
  { id: 'streak-100', name: 'Fogo eterno', description: 'Complete missões em 100 dias seguidos', rarity: 'legendary', icon: 'flame', goal: 100, value: (s) => s.bestStreak },
  { id: 'quests-1000', name: 'Lenda viva', description: 'Conclua 1.000 missões', rarity: 'legendary', icon: 'swords', goal: 1000, value: (s) => s.quests },
  { id: 'early', name: 'Antes do sol', description: 'Conclua uma missão entre 4h e 6h da manhã', rarity: 'rare', icon: 'sunrise', hidden: true, goal: 1, value: (s) => s.early },
  { id: 'late', name: 'Coruja', description: 'Conclua uma missão depois das 23h', rarity: 'rare', icon: 'moon', hidden: true, goal: 1, value: (s) => s.late },
  { id: 'comeback', name: 'Recomeço', description: 'Volte à jornada depois de uma semana longe', rarity: 'rare', icon: 'sprout', hidden: true, goal: 1, value: (s) => s.comebacks },
  { id: 'balance', name: 'Equilíbrio', description: 'Ganhe XP nos 6 atributos em um só dia', rarity: 'epic', icon: 'scale', hidden: true, goal: 1, value: (s) => s.balancedDays },
]

export interface HistoryInput {
  /** Todas as versões, inclusive arquivadas. */
  quests: Quest[]
  completions: QuestCompletion[]
  ledger: LedgerEntry[]
  inventory: InventoryItem[]
  restWeekdays: number[]
  today: DayKey
}

export function computeStats({ quests, completions, ledger, inventory, restWeekdays, today }: HistoryInput): AchievementStats {
  const totals = computeTotals(ledger)
  const active = new Map(completions.map((c) => [c.id, c]))
  const days = [...new Set(completions.map((c) => c.day))].sort()
  const hours = completions.map((c) => new Date(c.completedAt).getHours())
  const count = <T>(items: T[], test: (item: T, index: number) => boolean) => items.filter(test).length

  const isFullDay = (day: DayKey) => {
    const scheduled = quests.filter((q) =>
      q.type === 'daily' && q.startDay <= day && (q.endDay === null || (q.status === 'archived' ? day < q.endDay : day <= q.endDay)) && periodKey(q.recurrence, day))
    return scheduled.length >= FULL_DAY_MIN_QUESTS && scheduled.every((q) => active.has(completionId(q.seriesId, day, null)))
  }
  const byDay = new Map<DayKey, LedgerEntry[]>()
  for (const entry of ledger) byDay.set(entry.day, [...(byDay.get(entry.day) ?? []), entry])
  const touched = (attributes: Record<AttributeId, number>) => ATTRIBUTE_IDS.filter((id) => attributes[id] > 0).length
  const skills = Object.values(totals.skills).filter((xp) => xp > 0)

  return {
    quests: completions.length,
    level: levelFromXp(totals.xp).level,
    bestStreak: bestStreak(days, restWeekdays),
    attributeXp: totals.attributes,
    attributesTouched: touched(totals.attributes),
    epicsDone: count(quests, (q) => q.type === 'epic' && viewQuest(q, active, today).done),
    // Etapas não contam: só a missão inteira é um grande feito.
    hardWins: count(completions, (c) => !c.stepId && (c.difficulty === 'epic' || c.difficulty === 'legendary')) +
      count(quests, (q) => q.steps.length > 0 && (q.difficulty === 'epic' || q.difficulty === 'legendary') && viewQuest(q, active, today).done),
    bestSkillLevel: Math.max(0, ...skills.map((xp) => levelFromXp(xp, 'skill').level)),
    skillsStarted: skills.length,
    coinsEarned: ledger.reduce((sum, e) => sum + (e.sourceType === 'quest' ? e.coins : 0), 0),
    redeemed: inventory.length,
    fullDays: count(days, isFullDay),
    balancedDays: count([...byDay.values()], (entries) => touched(computeTotals(entries).attributes) === ATTRIBUTE_IDS.length),
    early: count(hours, (h) => h === 4 || h === 5),
    late: count(hours, (h) => h === 23),
    comebacks: count(days, (day, i) => i > 0 && addDays(days[i - 1]!, COMEBACK_DAYS) < day),
  }
}

export const isEarned = (a: Achievement, stats: AchievementStats) => a.value(stats) >= a.goal
