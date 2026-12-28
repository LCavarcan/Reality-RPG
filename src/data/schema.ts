import * as z from 'zod'
import { ATTRIBUTE_IDS } from '../domain/attributes'
import { DIFFICULTY_IDS } from '../domain/balance'

/** Fonte única dos tipos gravados. O backup é validado por estes mesmos esquemas. */
const timestamp = z.number().int().nonnegative()
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const attributes = z.partialRecord(z.enum(ATTRIBUTE_IDS), z.number())
const weekday = z.number().int().min(0).max(6)

/** Campos que permitem unir dados de dois aparelhos no futuro. */
const record = z.object({ id: z.string().min(1), updatedAt: timestamp, deletedAt: timestamp.nullable() })

export const CAPE_IDS = ['ember', 'moss', 'dusk', 'bone'] as const

export const characterSchema = record.extend({
  name: z.string().min(1).max(24),
  cape: z.enum(CAPE_IDS),
  createdAt: timestamp,
})

export const recurrenceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('daily'), weekdays: z.array(weekday).min(1) }),
  z.object({ kind: z.literal('weekly') }),
  z.object({ kind: z.literal('monthly') }),
])

export const questSchema = record.extend({
  title: z.string().min(1).max(60),
  description: z.string(),
  type: z.enum(['daily', 'weekly', 'monthly', 'single', 'epic']),
  category: z.enum(ATTRIBUTE_IDS),
  difficulty: z.enum(DIFFICULTY_IDS),
  attributes,
  skillId: z.string().nullable(),
  dueDay: day.nullable(),
  recurrence: recurrenceSchema,
  steps: z.array(z.object({ id: z.string(), title: z.string() })),
  status: z.enum(['active', 'completed', 'archived']),
  /** Mudar a recorrência encerra esta versão (endDay) e cria outra com o mesmo seriesId. */
  seriesId: z.string(),
  startDay: day,
  endDay: day.nullable(),
  createdAt: timestamp,
})

/** O id é "missão:período" (ou "missão:etapa"), então a mesma conclusão nunca se repete. */
export const completionSchema = record.extend({
  questId: z.string(),
  period: z.string(),
  stepId: z.string().nullable(),
  day,
  completedAt: timestamp,
  title: z.string(),
  difficulty: z.enum(DIFFICULTY_IDS),
  xp: z.number().int(),
  coins: z.number().int(),
})

export const ledgerSchema = record.extend({
  kind: z.enum(['gain', 'reversal', 'spend']),
  xp: z.number().int(),
  coins: z.number().int(),
  attributes,
  skillId: z.string().nullable(),
  sourceType: z.enum(['quest', 'reward']),
  sourceId: z.string(),
  day,
  at: timestamp,
})

export const skillSchema = record.extend({ name: z.string().min(1), attribute: z.enum(ATTRIBUTE_IDS), parentId: z.string().nullable(), custom: z.boolean() })
export const skillUnlockSchema = record.extend({ unlockedAt: timestamp })
export const achievementUnlockSchema = record.extend({ unlockedAt: timestamp })
export const rewardSchema = record.extend({ name: z.string().min(1), description: z.string(), cost: z.number().int().positive(), icon: z.string(), minLevel: z.number().int().min(1).default(1), createdAt: timestamp })
export const inventoryItemSchema = record.extend({
  rewardId: z.string(),
  name: z.string(),
  icon: z.string(),
  cost: z.number().int(),
  acquiredAt: timestamp,
  usedAt: timestamp.nullable(),
})
export const settingsSchema = record.extend({
  dayStartHour: z.number().int().min(0).max(6),
  restWeekdays: z.array(weekday),
  lastBackupAt: timestamp.nullable(),
  sound: z.boolean().default(false),
})

export const tableSchemas = {
  character: characterSchema,
  quests: questSchema,
  questCompletions: completionSchema,
  ledger: ledgerSchema,
  skills: skillSchema,
  skillUnlocks: skillUnlockSchema,
  achievementUnlocks: achievementUnlockSchema,
  rewards: rewardSchema,
  inventoryItems: inventoryItemSchema,
  settings: settingsSchema,
} as const
export type TableName = keyof typeof tableSchemas
export const TABLE_NAMES = Object.keys(tableSchemas) as TableName[]

export type Character = z.infer<typeof characterSchema>
export type CapeId = Character['cape']
export type Quest = z.infer<typeof questSchema>
export type QuestCompletion = z.infer<typeof completionSchema>
export type LedgerEntry = z.infer<typeof ledgerSchema>
export type Skill = z.infer<typeof skillSchema>
export type SkillUnlock = z.infer<typeof skillUnlockSchema>
export type AchievementUnlock = z.infer<typeof achievementUnlockSchema>
export type Reward = z.infer<typeof rewardSchema>
export type InventoryItem = z.infer<typeof inventoryItemSchema>
export type Settings = z.infer<typeof settingsSchema>
