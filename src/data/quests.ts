import { ATTRIBUTE_IDS, splitXp, type AttributeId, type AttributeWeights } from '../domain/attributes'
import type { Difficulty } from '../domain/balance'
import { addDays, type DayKey } from '../domain/days'
import { levelFromXp } from '../domain/leveling'
import { computeTotals, type Totals } from '../domain/progress'
import { completionId, viewQuest, type QuestType, type Reward } from '../domain/quests'
import type { Recurrence } from '../domain/recurrence'
import { db as defaultDb, type GameDatabase } from './db'
import { getTotals } from './repository'
import { questSchema, type LedgerEntry, type Quest, type QuestCompletion } from './schema'

export interface QuestInput {
  title: string
  description: string
  type: QuestType
  difficulty: Difficulty
  /** Um ou dois. O primeiro é a categoria da missão. */
  attributes: AttributeId[]
  skillId: string | null
  dueDay: DayKey | null
  /** Só para missões diárias. */
  weekdays: number[]
  /** Só para grandes objetivos. */
  steps: { id: string; title: string }[]
}

const recurrenceOf = (input: QuestInput): Recurrence => {
  if (input.type === 'daily') return { kind: 'daily', weekdays: [...input.weekdays].sort() }
  if (input.type === 'weekly' || input.type === 'monthly') return { kind: input.type }
  return { kind: 'none' }
}

const fieldsOf = (input: QuestInput) => ({
  title: input.title.trim(),
  description: input.description.trim(),
  category: input.attributes[0],
  difficulty: input.difficulty,
  attributes: Object.fromEntries(input.attributes.map((id) => [id, 1])),
  skillId: input.skillId,
  dueDay: input.type === 'single' || input.type === 'epic' ? input.dueDay : null,
  steps: input.type === 'epic' ? input.steps.map((s) => ({ id: s.id, title: s.title.trim() })) : [],
})

export async function createQuest(input: QuestInput, today: DayKey, db: GameDatabase = defaultDb): Promise<Quest> {
  const id = crypto.randomUUID()
  const now = Date.now()
  const quest = questSchema.parse({
    id, seriesId: id, type: input.type, recurrence: recurrenceOf(input), ...fieldsOf(input),
    status: 'active', startDay: today, endDay: null, createdAt: now, updatedAt: now, deletedAt: null,
  })
  await db.quests.add(quest)
  return quest
}

/** O tipo não muda. Trocar os dias encerra a versão antiga para preservar a taxa de conclusão. */
export async function updateQuest(id: string, input: QuestInput, today: DayKey, db: GameDatabase = defaultDb) {
  await db.transaction('rw', db.quests, async () => {
    const quest = await db.quests.get(id)
    if (!quest) throw new Error('Missão não encontrada')
    const now = Date.now()
    const recurrence = recurrenceOf({ ...input, type: quest.type })
    const next = questSchema.parse({ ...quest, ...fieldsOf({ ...input, type: quest.type }), recurrence, updatedAt: now })
    if (JSON.stringify(recurrence) === JSON.stringify(quest.recurrence) || quest.startDay >= today) {
      await db.quests.put(next)
      return
    }
    await db.quests.put({ ...quest, endDay: addDays(today, -1), updatedAt: now })
    await db.quests.add({ ...next, id: crypto.randomUUID(), startDay: today, createdAt: now })
  })
}

/** Sai das listas, mas o histórico e o XP ficam. */
export async function archiveQuest(id: string, today: DayKey, db: GameDatabase = defaultDb) {
  await db.quests.update(id, { status: 'archived', endDay: today, updatedAt: Date.now() })
}

export async function unarchiveQuest(quest: Quest, db: GameDatabase = defaultDb) {
  await db.quests.update(quest.id, { status: quest.status, endDay: quest.endDay, updatedAt: Date.now() })
}

export interface CompletionResult {
  completionId: string
  reward: Reward
  levelUp: { level: number; attributes: { id: AttributeId; level: number }[] } | null
}

const activeCompletions = async (seriesId: string, db: GameDatabase) =>
  new Map(
    (await db.questCompletions.where('id').startsWith(`${seriesId}:`).toArray())
      .filter((c) => c.deletedAt === null)
      .map((c) => [c.id, c]),
  )

/** Evita reler o histórico inteiro só para somar o que acabou de entrar. */
const plus = (totals: Totals, gain: LedgerEntry): Totals => {
  const added = computeTotals([gain])
  const attributes = { ...totals.attributes }
  for (const id of ATTRIBUTE_IDS) attributes[id] += added.attributes[id]
  return { ...totals, xp: totals.xp + added.xp, attributes }
}

const levelUpBetween = (before: Totals, after: Totals): CompletionResult['levelUp'] => {
  const level = levelFromXp(after.xp).level
  if (level <= levelFromXp(before.xp).level) return null
  const attributes = ATTRIBUTE_IDS.flatMap((id) => {
    const reached = levelFromXp(after.attributes[id], 'attribute').level
    return reached > levelFromXp(before.attributes[id], 'attribute').level ? [{ id, level: reached }] : []
  })
  return { level, attributes }
}

/**
 * Devolve null se não havia nada a concluir (ex.: toque repetido).
 * Quem já tem os totais pode passá-los: servem só para detectar a subida de nível.
 */
export async function completeQuest(
  questId: string, today: DayKey, stepId: string | null = null, db: GameDatabase = defaultDb, knownTotals?: Totals,
): Promise<CompletionResult | null> {
  return db.transaction('rw', db.quests, db.questCompletions, db.ledger, async () => {
    const quest = await db.quests.get(questId)
    if (!quest || quest.status !== 'active') return null
    const view = viewQuest(quest, await activeCompletions(quest.seriesId, db), today)
    if (view.done || !view.period) return null
    const step = quest.steps.length > 0 ? (stepId ?? view.nextStepId) : null
    if (step && (view.doneSteps.has(step) || !quest.steps.some((s) => s.id === step))) return null

    const before = knownTotals ?? (await getTotals(db))
    const now = Date.now()
    const id = completionId(quest.seriesId, view.period, step)
    const completion: QuestCompletion = {
      id, questId, period: view.period, stepId: step, day: today, completedAt: now,
      title: step ? `${quest.title}: ${quest.steps.find((s) => s.id === step)!.title}` : quest.title,
      difficulty: quest.difficulty, xp: view.reward.xp, coins: view.reward.coins, updatedAt: now, deletedAt: null,
    }
    await db.questCompletions.put(completion)
    const gain: LedgerEntry = {
      id: crypto.randomUUID(), kind: 'gain', xp: view.reward.xp, coins: view.reward.coins,
      attributes: splitXp(view.reward.xp, quest.attributes), skillId: quest.skillId,
      sourceType: 'quest', sourceId: id, day: today, at: now, updatedAt: now, deletedAt: null,
    }
    await db.ledger.add(gain)
    const finished = quest.recurrence.kind === 'none' && (!step || view.doneSteps.size + 1 === quest.steps.length)
    if (finished) await db.quests.update(questId, { status: 'completed', updatedAt: now })
    return { completionId: id, reward: view.reward, levelUp: levelUpBetween(before, plus(before, gain)) }
  })
}

/** Estorna exatamente o que a conclusão concedeu, no mesmo dia em que foi lançada. */
export async function undoCompletion(id: string, db: GameDatabase = defaultDb): Promise<boolean> {
  return db.transaction('rw', db.quests, db.questCompletions, db.ledger, async () => {
    const completion = await db.questCompletions.get(id)
    if (!completion || completion.deletedAt !== null) return false
    const now = Date.now()
    const entries = await db.ledger.where('sourceId').equals(id).sortBy('at')
    const gain = entries.filter((e) => e.kind === 'gain').at(-1)
    if (!gain) return false
    const negative: AttributeWeights = Object.fromEntries(Object.entries(gain.attributes).map(([k, v]) => [k, -v]))
    const reversal: LedgerEntry = {
      ...gain, id: crypto.randomUUID(), kind: 'reversal', xp: 0 - gain.xp, coins: 0 - gain.coins, attributes: negative, at: now, updatedAt: now,
    }
    await db.ledger.add(reversal)
    await db.questCompletions.put({ ...completion, deletedAt: now, updatedAt: now })
    const quest = await db.quests.get(completion.questId)
    if (quest?.status === 'completed') await db.quests.update(quest.id, { status: 'active', updatedAt: now })
    return true
  })
}
