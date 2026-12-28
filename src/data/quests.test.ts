import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { isCurrent, scheduleLabel, viewQuest } from '../domain/quests'
import { GameDatabase } from './db'
import { archiveQuest, completeQuest, createQuest, undoCompletion, unarchiveQuest, updateQuest, type QuestInput } from './quests'
import { getTotals } from './repository'

const MON = '2026-12-28', TUE = '2026-12-29', WED = '2026-12-30'
const base: QuestInput = {
  title: 'Treino', description: '', type: 'daily', difficulty: 'hard', attributes: ['vit', 'dis'],
  skillId: 'fitness', dueDay: null, weekdays: [0, 1, 2, 3, 4, 5, 6], steps: [],
}
const epic: QuestInput = {
  ...base, type: 'epic', difficulty: 'legendary', attributes: ['cri'], steps: ['a', 'b', 'c'].map((id) => ({ id, title: id })),
}
let db: GameDatabase
beforeEach(() => { db = new GameDatabase(`missoes-${crypto.randomUUID()}`) })
const current = async () => (await db.quests.toArray()).filter(isCurrent)

describe('concluir', () => {
  it('concede XP, moedas, atributos e habilidade', async () => {
    const q = await createQuest(base, MON, db)
    const result = await completeQuest(q.id, MON, null, db)
    expect(result?.reward).toEqual({ xp: 60, coins: 25 })
    expect(await getTotals(db)).toMatchObject({ xp: 60, coins: 25, attributes: { vit: 30, dis: 30 }, skills: { fitness: 60 } })
  })
  it('toques simultâneos pagam uma vez só', async () => {
    const q = await createQuest(base, MON, db)
    const results = await Promise.all([1, 2, 3].map(() => completeQuest(q.id, MON, null, db)))
    expect(results.filter(Boolean)).toHaveLength(1)
    expect((await getTotals(db)).xp).toBe(60)
  })
  it('volta no dia seguinte, mas só uma vez por semana se for semanal', async () => {
    const daily = await createQuest(base, MON, db)
    const weekly = await createQuest({ ...base, type: 'weekly' }, MON, db)
    for (const day of [MON, TUE]) for (const q of [daily, weekly]) await completeQuest(q.id, day, null, db)
    expect((await getTotals(db)).xp).toBe(180)
  })
  it('não conclui fora dos dias escolhidos', async () => {
    const q = await createQuest({ ...base, weekdays: [3] }, MON, db)
    expect(await completeQuest(q.id, MON, null, db)).toBeNull()
    expect(await completeQuest(q.id, WED, null, db)).not.toBeNull()
  })
  it('avisa a subida de nível e os atributos que subiram', async () => {
    const q = await createQuest(base, MON, db)
    expect((await completeQuest(q.id, MON, null, db))?.levelUp).toBeNull()
    const up = (await completeQuest(q.id, TUE, null, db))?.levelUp
    expect(up?.level).toBe(2)
    expect(up?.attributes).toEqual([])
    const big = await createQuest({ ...base, type: 'single', difficulty: 'legendary', attributes: ['int'] }, TUE, db)
    expect((await completeQuest(big.id, TUE, null, db))?.levelUp?.attributes).toEqual([{ id: 'int', level: 4 }])
  })
})

describe('desfazer', () => {
  it('zera os ganhos e permite concluir de novo', async () => {
    const q = await createQuest(base, MON, db)
    const { completionId } = (await completeQuest(q.id, MON, null, db))!
    expect(await undoCompletion(completionId, db)).toBe(true)
    expect(await undoCompletion(completionId, db)).toBe(false)
    expect(await getTotals(db)).toMatchObject({ xp: 0, coins: 0, attributes: { vit: 0, dis: 0 } })
    await completeQuest(q.id, MON, null, db)
    expect((await getTotals(db)).xp).toBe(60)
  })
  it('estorna o valor da época, mesmo após mudar a dificuldade', async () => {
    const q = await createQuest(base, MON, db)
    const { completionId } = (await completeQuest(q.id, MON, null, db))!
    await updateQuest(q.id, { ...base, difficulty: 'easy' }, MON, db)
    await undoCompletion(completionId, db)
    expect((await getTotals(db)).xp).toBe(0)
  })
  it('reabre uma missão pontual', async () => {
    const q = await createQuest({ ...base, type: 'single' }, MON, db)
    const { completionId } = (await completeQuest(q.id, MON, null, db))!
    expect((await db.quests.get(q.id))?.status).toBe('completed')
    await undoCompletion(completionId, db)
    expect((await db.quests.get(q.id))?.status).toBe('active')
  })
})

describe('grandes objetivos', () => {
  it('as etapas somam o total e a última paga o bônus', async () => {
    const q = await createQuest(epic, MON, db)
    const xp: number[] = []
    for (let i = 0; i < 3; i++) xp.push((await completeQuest(q.id, MON, null, db))!.reward.xp)
    expect(xp).toEqual([80, 80, 240])
    expect((await getTotals(db)).coins).toBe(150)
    expect((await db.quests.get(q.id))?.status).toBe('completed')
  })
  it('desfazer e refazer uma etapa do meio mantém o total', async () => {
    const q = await createQuest(epic, MON, db)
    const first = (await completeQuest(q.id, MON, 'a', db))!
    await completeQuest(q.id, MON, 'b', db)
    await completeQuest(q.id, MON, 'c', db)
    await undoCompletion(first.completionId, db)
    expect((await db.quests.get(q.id))?.status).toBe('active')
    await completeQuest(q.id, TUE, null, db)
    expect((await getTotals(db)).xp).toBe(400)
  })
})

describe('editar e encerrar', () => {
  it('mudar os dias cria outra versão sem permitir XP em dobro', async () => {
    const q = await createQuest(base, MON, db)
    await completeQuest(q.id, TUE, null, db)
    await updateQuest(q.id, { ...base, weekdays: [2, 3] }, TUE, db)
    expect((await db.quests.get(q.id))?.endDay).toBe(MON)
    const [next] = await current()
    expect(next).toMatchObject({ seriesId: q.id, startDay: TUE })
    expect(await completeQuest(next!.id, TUE, null, db)).toBeNull()
  })
  it('mudar só o nome mantém a mesma versão', async () => {
    const q = await createQuest(base, MON, db)
    await updateQuest(q.id, { ...base, title: 'Corrida' }, WED, db)
    expect(await db.quests.toArray()).toMatchObject([{ id: q.id, title: 'Corrida' }])
  })
  it('encerrar mantém o XP e pode ser desfeito', async () => {
    const q = await createQuest(base, MON, db)
    await completeQuest(q.id, MON, null, db)
    await archiveQuest(q.id, MON, db)
    expect(await current()).toHaveLength(0)
    expect((await getTotals(db)).xp).toBe(60)
    await unarchiveQuest(q, db)
    expect(await current()).toHaveLength(1)
  })
  it('recusa missão sem nome ou sem dias', async () => {
    await expect(createQuest({ ...base, title: ' ' }, MON, db)).rejects.toThrow()
    await expect(createQuest({ ...base, weekdays: [] }, MON, db)).rejects.toThrow()
  })
})

describe('exibição', () => {
  it('descreve quando a missão acontece', async () => {
    const label = async (input: Partial<QuestInput>) => scheduleLabel(await createQuest({ ...base, ...input }, MON, db), MON)
    expect(await label({})).toBe('Todos os dias')
    expect(await label({ weekdays: [1, 2, 3, 4, 5] })).toBe('Dias úteis')
    expect(await label({ weekdays: [0, 1, 5] })).toBe('Seg, sex e dom')
    expect(await label({ type: 'single', dueDay: TUE })).toBe('Para amanhã')
    expect(await label({ type: 'single', dueDay: '2026-12-20' })).toBe('Era para 20/12')
  })
  it('missão fora do dia não tem período', async () => {
    const q = await createQuest({ ...base, weekdays: [3] }, MON, db)
    expect(viewQuest(q, new Map(), MON)).toMatchObject({ period: null, done: false })
  })
})
