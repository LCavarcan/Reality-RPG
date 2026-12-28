import { ACHIEVEMENTS, computeStats, isEarned } from '../domain/achievements'
import { dayKey } from '../domain/days'
import { db as defaultDb, type GameDatabase } from './db'
import { undoCompletion } from './quests'
import { getSettings } from './repository'

const kept = <T extends { deletedAt: number | null }>(rows: T[]) => rows.filter((row) => row.deletedAt === null)
const tablesOf = (db: GameDatabase) => [db.quests, db.questCompletions, db.ledger, db.inventoryItems, db.settings, db.achievementUnlocks]

async function readStats(db: GameDatabase) {
  const [quests, completions, ledger, inventory, settings] = await Promise.all([
    db.quests.toArray(), db.questCompletions.toArray(), db.ledger.toArray(), db.inventoryItems.toArray(), getSettings(db),
  ])
  return computeStats({
    quests: kept(quests), completions: kept(completions), ledger: kept(ledger), inventory: kept(inventory),
    restWeekdays: settings.restWeekdays, today: dayKey(new Date(), settings.dayStartHour),
  })
}

/** Grava as conquistas recém-alcançadas e devolve só elas. */
export async function unlockEarned(db: GameDatabase = defaultDb): Promise<string[]> {
  return db.transaction('rw', tablesOf(db), async () => {
    const stats = await readStats(db)
    const unlocked = new Set(kept(await db.achievementUnlocks.toArray()).map((u) => u.id))
    const fresh = ACHIEVEMENTS.filter((a) => !unlocked.has(a.id) && isEarned(a, stats)).map((a) => a.id)
    const now = Date.now()
    await db.achievementUnlocks.bulkPut(fresh.map((id) => ({ id, unlockedAt: now, updatedAt: now, deletedAt: null })))
    return fresh
  })
}

/**
 * Desfaz uma conclusão e as conquistas que só ela havia liberado.
 * Conquistas anteriores à conclusão nunca são retiradas.
 */
export async function undoCompletionAndUnlocks(id: string, db: GameDatabase = defaultDb): Promise<boolean> {
  return db.transaction('rw', tablesOf(db), async () => {
    const completion = await db.questCompletions.get(id)
    if (!completion || !(await undoCompletion(id, db))) return false
    const stats = await readStats(db)
    const now = Date.now()
    for (const unlock of kept(await db.achievementUnlocks.toArray())) {
      const achievement = ACHIEVEMENTS.find((a) => a.id === unlock.id)
      if (achievement && unlock.unlockedAt >= completion.completedAt && !isEarned(achievement, stats)) {
        await db.achievementUnlocks.put({ ...unlock, deletedAt: now, updatedAt: now })
      }
    }
    return true
  })
}
