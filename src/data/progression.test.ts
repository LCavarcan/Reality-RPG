import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { ACHIEVEMENTS, computeStats, type HistoryInput } from '../domain/achievements'
import { ATTRIBUTE_IDS } from '../domain/attributes'
import { undoCompletionAndUnlocks, unlockEarned } from './achievements'
import { createBackup, parseBackup } from './backup'
import { GameDatabase } from './db'
import { completeQuest, createQuest, type QuestInput } from './quests'
import { getTotals, saveCharacter } from './repository'
import { redeemReward, saveReward, setItemUsed, undoRedeem } from './rewards'
import type { QuestCompletion } from './schema'
import { createSkill } from './skills'

const DAY = '2026-12-28'
const base: QuestInput = {
  title: 'Missão', description: '', type: 'single', difficulty: 'hard', attributes: ['int'], skillId: null, dueDay: null, weekdays: [0, 1, 2, 3, 4, 5, 6], steps: [],
}
let db: GameDatabase
beforeEach(() => { db = new GameDatabase(`progresso-${crypto.randomUUID()}`) })
const win = async (input: Partial<QuestInput> = {}, day = DAY) => {
  const quest = await createQuest({ ...base, ...input }, day, db)
  return (await completeQuest(quest.id, day, null, db))!
}
const unlocked = async () => (await db.achievementUnlocks.toArray()).filter((u) => u.deletedAt === null).map((u) => u.id)

const completion = (day: string, at = new Date(`${day}T12:00:00`)): QuestCompletion => ({
  id: `q:${day}:${at.getTime()}`, questId: 'q', period: day, stepId: null, day, completedAt: at.getTime(), title: 'x', difficulty: 'easy', xp: 10, coins: 5, updatedAt: 0, deletedAt: null,
})
const stats = (input: Partial<HistoryInput>) => computeStats({ quests: [], completions: [], ledger: [], inventory: [], restWeekdays: [], today: DAY, ...input })

describe('conquistas', () => {
  it('têm ids únicos e nenhuma nasce desbloqueada', async () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    expect(await unlockEarned(db)).toEqual([])
  })
  it('desbloqueia uma vez só, mesmo com chamadas simultâneas', async () => {
    await win()
    const results = await Promise.all([unlockEarned(db), unlockEarned(db)])
    expect(results.flat().filter((id) => id === 'first-step')).toHaveLength(1)
    expect(await unlockEarned(db)).toEqual([])
  })
  it('desfazer retira só o que aquela conclusão liberou, e pode voltar', async () => {
    await win()
    await unlockEarned(db)
    const old = await db.achievementUnlocks.toArray()
    await db.achievementUnlocks.bulkPut(old.map((u) => ({ ...u, unlockedAt: 1 })))
    const { completionId } = await win({ difficulty: 'epic' })
    expect(await unlockEarned(db)).toContain('hard-win')
    await undoCompletionAndUnlocks(completionId, db)
    const left = await unlocked()
    expect(left).toContain('first-step')
    expect(left).not.toContain('hard-win')
    await win({ difficulty: 'epic' })
    expect(await unlockEarned(db)).toContain('hard-win')
  })
  it('dia completo exige todas as diárias, e pelo menos três', async () => {
    await win({ type: 'daily' })
    await win({ type: 'daily' })
    expect(await unlockEarned(db)).not.toContain('full-day')
    const third = await createQuest({ ...base, type: 'daily' }, DAY, db)
    expect(await unlockEarned(db)).not.toContain('full-day')
    await completeQuest(third.id, DAY, null, db)
    expect(await unlockEarned(db)).toContain('full-day')
  })
  it('explorador e equilíbrio pedem os seis atributos', async () => {
    for (const id of ATTRIBUTE_IDS.slice(0, 5)) await win({ attributes: [id] })
    expect(await unlockEarned(db)).not.toContain('explorer')
    await win({ attributes: ['ind'] })
    expect(await unlockEarned(db)).toEqual(expect.arrayContaining(['explorer', 'balance']))
  })
  it('um grande objetivo só conta inteiro', async () => {
    const steps = ['a', 'b'].map((id) => ({ id, title: id }))
    const quest = await createQuest({ ...base, type: 'epic', difficulty: 'legendary', steps }, DAY, db)
    await completeQuest(quest.id, DAY, null, db)
    const early = await unlockEarned(db)
    expect(early).not.toContain('creator')
    expect(early).not.toContain('hard-win')
    await completeQuest(quest.id, DAY, null, db)
    expect(await unlockEarned(db)).toEqual(expect.arrayContaining(['creator', 'hard-win']))
  })
  it('reconhece horários e o retorno após uma semana', () => {
    expect(stats({ completions: [completion('2026-12-01'), completion('2026-12-08')] }).comebacks).toBe(0)
    expect(stats({ completions: [completion('2026-12-01'), completion('2026-12-09')] }).comebacks).toBe(1)
    const at = (h: number) => stats({ completions: [completion(DAY, new Date(2026, 11, 28, h, 30))] })
    expect([3, 4, 5, 6].map((h) => at(h).early)).toEqual([0, 1, 1, 0])
    expect([22, 23].map((h) => at(h).late)).toEqual([0, 1])
  })
})

describe('recompensas', () => {
  const reward = { name: 'Cinema', description: '', cost: 20, icon: 'film', minLevel: 1 }
  const add = async (changes = {}) => {
    await saveReward({ ...reward, ...changes }, null, db)
    return (await db.rewards.toArray()).at(-1)!
  }
  it('gasta moedas sem mexer no XP e não deixa gastar o que não tem', async () => {
    const { id } = await add()
    expect(await redeemReward(id, DAY, db)).toBeNull()
    await win()
    const results = await Promise.all([redeemReward(id, DAY, db), redeemReward(id, DAY, db)])
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(await getTotals(db)).toMatchObject({ xp: 60, coins: 5 })
    expect(await unlockEarned(db)).toContain('first-reward')
  })
  it('respeita o nível mínimo', async () => {
    const { id } = await add({ minLevel: 2 })
    await win()
    expect(await redeemReward(id, DAY, db)).toBeNull()
    await win()
    expect(await redeemReward(id, DAY, db)).not.toBeNull()
  })
  it('devolve as moedas, menos se o item já foi usado', async () => {
    await win()
    const { id } = await add()
    const first = (await redeemReward(id, DAY, db))!
    expect(await undoRedeem(first.id, db)).toBe(true)
    expect(await undoRedeem(first.id, db)).toBe(false)
    expect((await getTotals(db)).coins).toBe(25)
    const second = (await redeemReward(id, DAY, db))!
    await setItemUsed(second.id, true, db)
    expect(await undoRedeem(second.id, db)).toBe(false)
    expect((await getTotals(db)).coins).toBe(5)
  })
  it('mudar o preço não altera resgates antigos', async () => {
    await win()
    const { id } = await add()
    await redeemReward(id, DAY, db)
    await saveReward({ ...reward, cost: 500 }, id, db)
    expect((await db.inventoryItems.toArray())[0]?.cost).toBe(20)
    expect(await db.rewards.count()).toBe(1)
  })
  it('recusa preço zero', async () => {
    await expect(add({ cost: 0 })).rejects.toThrow()
  })
})

it('o backup leva habilidades, recompensas, itens e conquistas', async () => {
  await saveCharacter({ name: 'Lua', cape: 'ember' }, db)
  await createSkill(' Xadrez ', 'int', db)
  await win()
  await saveReward({ name: 'Cinema', description: '', cost: 20, icon: 'film', minLevel: 1 }, null, db)
  await redeemReward((await db.rewards.toArray())[0]!.id, DAY, db)
  await unlockEarned(db)
  const { data } = parseBackup(JSON.stringify(await createBackup(db)))
  expect(data.skills[0]?.name).toBe('Xadrez')
  expect([data.rewards, data.inventoryItems].map((t) => t.length)).toEqual([1, 1])
  expect(data.achievementUnlocks.length).toBeGreaterThan(0)
})
