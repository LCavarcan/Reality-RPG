import Dexie, { type EntityTable } from 'dexie'
import type {
  AchievementUnlock, Character, InventoryItem, LedgerEntry, Quest, QuestCompletion, Reward, Settings, Skill, SkillUnlock,
} from './schema'

/** Cópia automática feita antes de uma importação. Fica fora do arquivo de backup. */
export interface Snapshot {
  id: string
  createdAt: number
  content: string
}

export class GameDatabase extends Dexie {
  character!: EntityTable<Character, 'id'>
  quests!: EntityTable<Quest, 'id'>
  questCompletions!: EntityTable<QuestCompletion, 'id'>
  ledger!: EntityTable<LedgerEntry, 'id'>
  skills!: EntityTable<Skill, 'id'>
  skillUnlocks!: EntityTable<SkillUnlock, 'id'>
  achievementUnlocks!: EntityTable<AchievementUnlock, 'id'>
  rewards!: EntityTable<Reward, 'id'>
  inventoryItems!: EntityTable<InventoryItem, 'id'>
  settings!: EntityTable<Settings, 'id'>
  snapshots!: EntityTable<Snapshot, 'id'>

  constructor(name = 'reality-rpg') {
    super(name)
    // Nunca altere uma versão já publicada: acrescente version(2) com upgrade().
    this.version(1).stores({
      character: 'id',
      quests: 'id, status, type, seriesId',
      questCompletions: 'id, questId, day',
      ledger: 'id, day, at, sourceId',
      skills: 'id, attribute',
      skillUnlocks: 'id',
      achievementUnlocks: 'id',
      rewards: 'id',
      inventoryItems: 'id, acquiredAt',
      settings: 'id',
      snapshots: 'id, createdAt',
    })
  }
}

export const db = new GameDatabase()
