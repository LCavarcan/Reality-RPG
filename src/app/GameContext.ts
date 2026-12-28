import { createContext, useContext } from 'react'
import type { Character, InventoryItem, LedgerEntry, Quest, QuestCompletion, Reward, Settings } from '../data/schema'
import type { AchievementStats } from '../domain/achievements'
import type { AttributeId } from '../domain/attributes'
import type { DayKey } from '../domain/days'
import type { Totals } from '../domain/progress'
import type { QuestView } from '../domain/quests'

export interface SkillOption {
  id: string
  name: string
  attribute: AttributeId
  custom: boolean
}

export interface Game {
  character: Character
  settings: Settings
  today: DayKey
  totals: Totals
  ledger: LedgerEntry[]
  completions: QuestCompletion[]
  quests: QuestView[]
  /** Todas as versões, inclusive arquivadas. */
  allQuests: Quest[]
  /** Básicas e criadas por você. */
  skills: SkillOption[]
  rewards: Reward[]
  /** Do resgate mais recente ao mais antigo. */
  inventory: InventoryItem[]
  stats: AchievementStats
  /** Conquista → momento do desbloqueio. */
  unlocks: Map<string, number>
}

export const GameContext = createContext<Game | null>(null)

export function useGame(): Game {
  const game = useContext(GameContext)
  if (!game) throw new Error('useGame precisa do GameContext')
  return game
}
