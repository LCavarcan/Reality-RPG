import { describe, expect, it } from 'vitest'
import type { LedgerEntry, Quest, QuestCompletion } from '../data/schema'
import { bucketsFor, buildHistory, completionRates, computeEvolution } from './chronicles'
import { addDays } from './days'

const TODAY = '2026-12-30' // quarta-feira
const gain = (day: string, xp: number, extra: Partial<LedgerEntry> = {}): LedgerEntry => ({
  id: `${day}${xp}`, kind: 'gain', xp, coins: 0, attributes: { int: xp }, skillId: null, sourceType: 'quest', sourceId: 's', day, at: 1, updatedAt: 1, deletedAt: null, ...extra,
})
const done = (seriesId: string, period: string, day = period): QuestCompletion => ({
  id: `${seriesId}:${period}`, questId: seriesId, period, stepId: null, day, completedAt: 1, title: 'x', difficulty: 'easy', xp: 10, coins: 5, updatedAt: 1, deletedAt: null,
})
const quest = (extra: Partial<Quest> = {}): Quest => ({
  id: 'q', seriesId: 'q', title: 'x', description: '', type: 'daily', category: 'int', difficulty: 'easy', attributes: { int: 1 }, skillId: null, dueDay: null,
  recurrence: { kind: 'daily', weekdays: [0, 1, 2, 3, 4, 5, 6] }, steps: [], status: 'active', startDay: '2026-12-01', endDay: null, createdAt: 1, updatedAt: 1, deletedAt: null, ...extra,
})

describe('intervalos', () => {
  it('são contínuos e terminam hoje', () => {
    for (const range of ['semana', 'mes', 'trimestre', 'ano'] as const) {
      const buckets = bucketsFor(range, TODAY)
      expect(buckets.at(-1)!.to).toBe(TODAY)
      for (let i = 1; i < buckets.length; i++) expect(buckets[i]!.from).toBe(addDays(buckets[i - 1]!.to, 1))
    }
  })
  it('meses curtos não são pulados', () => {
    expect(bucketsFor('ano', '2027-03-31').map((b) => b.from.slice(0, 7)).slice(-3)).toEqual(['2027-01', '2027-02', '2027-03'])
  })
})

describe('evolução', () => {
  it('conta o que veio antes no acumulado, mas não no ganho do período', () => {
    const e = computeEvolution([gain('2026-01-01', 80), gain('2026-12-29', 50), gain(TODAY, 20)], [done('a', TODAY)], 'semana', TODAY)
    expect(e).toMatchObject({ xp: 70, quests: 1, gained: { int: 70 } })
    expect(e.buckets[0]!.level).toBe(2)
    expect(e.buckets.at(-1)!.attributes.int).toBe(150)
  })
  it('a soma é a mesma em qualquer visão que cubra os dados', () => {
    const ledger = [gain('2026-12-25', 10), gain('2026-12-28', 25), gain('2026-12-28', -25), gain(TODAY, 60)]
    for (const range of ['semana', 'mes', 'trimestre', 'ano'] as const) expect(computeEvolution(ledger, [], range, TODAY).xp).toBe(70)
  })
})

describe('taxa de conclusão', () => {
  it('hoje só conta depois de feito', () => {
    const week = '2026-12-24'
    const past = [24, 25, 26].map((d) => done('q', `2026-12-${d}`))
    expect(completionRates([quest()], past, week, TODAY).daily).toEqual({ done: 3, expected: 6 })
    expect(completionRates([quest()], [...past, done('q', TODAY)], week, TODAY).daily).toEqual({ done: 4, expected: 7 })
  })
  it('começa quando a missão foi criada e respeita os dias escolhidos', () => {
    const q = quest({ startDay: '2026-12-28', recurrence: { kind: 'daily', weekdays: [1, 5] } })
    expect(completionRates([q], [], '2026-12-01', TODAY).daily).toEqual({ done: 0, expected: 1 })
  })
  it('soma as versões de uma missão editada sem contar dias em dobro', () => {
    const old = quest({ endDay: '2026-12-27', startDay: '2026-12-26' })
    const next = quest({ id: 'q2', startDay: '2026-12-28' })
    expect(completionRates([old, next], [done('q', '2026-12-27'), done('q', '2026-12-28')], '2026-12-01', TODAY).daily).toEqual({ done: 2, expected: 4 })
  })
  it('excluir a missão não gera pendência naquele dia', () => {
    const q = quest({ status: 'archived', startDay: '2026-12-28', endDay: '2026-12-29' })
    expect(completionRates([q], [done('q', '2026-12-28')], '2026-12-01', TODAY).daily).toEqual({ done: 1, expected: 1 })
  })
  it('a semana atual e as pontuais ficam de fora', () => {
    const weekly = quest({ type: 'weekly', recurrence: { kind: 'weekly' }, startDay: '2026-12-21' })
    const single = quest({ id: 's', seriesId: 's', type: 'single', recurrence: { kind: 'none' } })
    const rates = completionRates([weekly, single], [done('q', '2026-W52', '2026-12-22')], '2026-12-01', TODAY)
    expect(rates).toEqual({ daily: { done: 0, expected: 0 }, weekly: { done: 1, expected: 1 }, monthly: { done: 0, expected: 0 } })
  })
})

it('o histórico junta missões, conquistas e resgates do mais novo ao mais antigo', () => {
  const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime()
  const items = buildHistory({
    completions: [{ ...done('q', '2026-12-28'), completedAt: at(28, 10) }],
    ledger: [gain('2026-12-28', 60, { sourceId: 'q:2026-12-28', attributes: { int: 20, vit: 40 } })],
    inventory: [{ id: 'i', rewardId: 'r', name: 'Cinema', icon: 'film', cost: 20, acquiredAt: at(29, 2), usedAt: null, updatedAt: 1, deletedAt: null }],
    unlocks: new Map([['first-step', at(29, 9)], ['nao-existe-mais', 1]]),
    dayStartHour: 3,
  })
  expect(items.map((i) => [i.kind, i.day, i.icon])).toEqual([['achievement', '2026-12-29', 'first-step'], ['reward', '2026-12-28', 'film'], ['quest', '2026-12-28', 'vit']])
})
