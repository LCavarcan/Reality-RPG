import { createContext, useContext } from 'react'
import type { Character, LedgerEntry, QuestCompletion, Settings } from '../data/schema'
import type { DayKey } from '../domain/days'
import type { Totals } from '../domain/progress'
import type { QuestView } from '../domain/quests'

export interface Game {
  character: Character
  settings: Settings
  today: DayKey
  totals: Totals
  ledger: LedgerEntry[]
  completions: QuestCompletion[]
  quests: QuestView[]
}

export const GameContext = createContext<Game | null>(null)

export function useGame(): Game {
  const game = useContext(GameContext)
  if (!game) throw new Error('useGame precisa do GameContext')
  return game
}
