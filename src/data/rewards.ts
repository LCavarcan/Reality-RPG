import type { DayKey } from '../domain/days'
import { levelFromXp } from '../domain/leveling'
import { db as defaultDb, type GameDatabase } from './db'
import { getTotals } from './repository'
import { rewardSchema, type InventoryItem } from './schema'

export interface RewardInput {
  name: string
  description: string
  cost: number
  icon: string
  minLevel: number
}

export async function saveReward(input: RewardInput, id: string | null = null, db: GameDatabase = defaultDb) {
  await db.transaction('rw', db.rewards, async () => {
    const now = Date.now()
    const existing = id ? await db.rewards.get(id) : undefined
    await db.rewards.put(rewardSchema.parse({
      ...input, name: input.name.trim(), description: input.description.trim(),
      id: existing?.id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? now, updatedAt: now, deletedAt: null,
    }))
  })
}

export const deleteReward = (id: string, db: GameDatabase = defaultDb) =>
  db.rewards.update(id, { deletedAt: Date.now(), updatedAt: Date.now() })
export const restoreReward = (id: string, db: GameDatabase = defaultDb) =>
  db.rewards.update(id, { deletedAt: null, updatedAt: Date.now() })

/** Devolve null se faltar moeda ou nível. */
export async function redeemReward(id: string, today: DayKey, db: GameDatabase = defaultDb): Promise<InventoryItem | null> {
  return db.transaction('rw', db.rewards, db.ledger, db.inventoryItems, async () => {
    const reward = await db.rewards.get(id)
    const totals = await getTotals(db)
    if (!reward || reward.deletedAt !== null || totals.coins < reward.cost || levelFromXp(totals.xp).level < reward.minLevel) return null
    const now = Date.now()
    const item: InventoryItem = {
      id: crypto.randomUUID(), rewardId: id, name: reward.name, icon: reward.icon, cost: reward.cost,
      acquiredAt: now, usedAt: null, updatedAt: now, deletedAt: null,
    }
    await db.inventoryItems.add(item)
    await db.ledger.add({
      id: crypto.randomUUID(), kind: 'spend', xp: 0, coins: -reward.cost, attributes: {}, skillId: null,
      sourceType: 'reward', sourceId: item.id, day: today, at: now, updatedAt: now, deletedAt: null,
    })
    return item
  })
}

/** Devolve as moedas. Só vale para itens ainda não usados. */
export async function undoRedeem(itemId: string, db: GameDatabase = defaultDb): Promise<boolean> {
  return db.transaction('rw', db.ledger, db.inventoryItems, async () => {
    const item = await db.inventoryItems.get(itemId)
    const spend = await db.ledger.where('sourceId').equals(itemId).first()
    if (!item || !spend || item.deletedAt !== null || item.usedAt !== null) return false
    const now = Date.now()
    await db.inventoryItems.put({ ...item, deletedAt: now, updatedAt: now })
    await db.ledger.add({ ...spend, id: crypto.randomUUID(), kind: 'reversal', coins: item.cost, at: now, updatedAt: now })
    return true
  })
}

export const setItemUsed = (id: string, used: boolean, db: GameDatabase = defaultDb) =>
  db.inventoryItems.update(id, { usedAt: used ? Date.now() : null, updatedAt: Date.now() })
