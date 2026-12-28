import { describe, expect, it } from 'vitest'
import { splitXp } from './attributes'
import { addDays, dayKey, weekKey } from './days'
import { chapterOf, levelFromXp, xpToNext } from './leveling'
import { computeTotals } from './progress'
import { expectedPeriods, periodKey } from './recurrence'
import { bestStreak, currentStreak } from './streak'

describe('níveis', () => {
  it('começa no nível 1 e nunca fica abaixo dele', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, current: 0, needed: 80, progress: 0 })
    expect(levelFromXp(-50).level).toBe(1)
  })
  it('sobe exatamente no limite', () => {
    expect(levelFromXp(79).level).toBe(1)
    expect(levelFromXp(80)).toMatchObject({ level: 2, current: 0 })
  })
  it('segue o ritmo aprovado com 100 XP por dia', () => {
    const daysTo = (level: number) => {
      let xp = 0
      for (let n = 1; n < level; n++) xp += xpToNext(n)
      return xp / 100
    }
    expect(daysTo(5)).toBeCloseTo(11, 0)
    expect(daysTo(10)).toBeGreaterThan(55)
    expect(daysTo(10)).toBeLessThan(68)
    expect(daysTo(20)).toBeGreaterThan(300)
    expect(daysTo(20)).toBeLessThan(345)
  })
  it('abre um capítulo a cada 10 níveis', () => {
    expect([1, 9, 10, 20].map(chapterOf)).toEqual([1, 1, 2, 3])
  })
})

describe('divisão de XP', () => {
  it('nunca perde nem cria XP', () => {
    for (const total of [1, 10, 25, 61, 400]) {
      const parts = splitXp(total, { int: 1, vit: 1, dis: 1 })
      expect(Object.values(parts).reduce((a, b) => a + b, 0)).toBe(total)
    }
  })
  it('respeita os pesos', () => expect(splitXp(60, { vit: 2, dis: 1 })).toEqual({ vit: 40, dis: 20 }))
  it('ignora pesos vazios', () => expect(splitXp(10, {})).toEqual({}))
})

describe('dias', () => {
  it('a madrugada conta como o dia anterior', () => {
    expect(dayKey(new Date(2027, 0, 1, 2, 59), 3)).toBe('2026-12-31')
    expect(dayKey(new Date(2027, 0, 1, 3, 0), 3)).toBe('2027-01-01')
  })
  it('atravessa mês, ano e ano bissexto', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
  it('usa a semana ISO na virada do ano', () => {
    expect(weekKey('2026-12-28')).toBe('2026-W53')
    expect(weekKey('2027-01-03')).toBe('2026-W53')
    expect(weekKey('2027-01-04')).toBe('2027-W01')
  })
})

describe('recorrência', () => {
  const weekdaysOnly = { kind: 'daily', weekdays: [1, 3, 5] } as const
  it('só existe nos dias escolhidos', () => {
    const r = { ...weekdaysOnly, weekdays: [...weekdaysOnly.weekdays] }
    expect(periodKey(r, '2026-12-28')).toBe('2026-12-28')
    expect(periodKey(r, '2026-12-29')).toBeNull()
    expect(expectedPeriods(r, '2026-12-28', '2027-01-03')).toEqual(['2026-12-28', '2026-12-30', '2027-01-01'])
  })
  it('conta um período por semana e por mês', () => {
    expect(expectedPeriods({ kind: 'weekly' }, '2026-12-28', '2027-01-04')).toEqual(['2026-W53', '2027-W01'])
    expect(expectedPeriods({ kind: 'monthly' }, '2026-12-30', '2027-01-02')).toEqual(['2026-12', '2027-01'])
    expect(expectedPeriods({ kind: 'none' }, '2026-12-01', '2026-12-31')).toEqual(['once'])
  })
})

describe('sequência', () => {
  it('não quebra porque hoje ainda não teve atividade', () => {
    expect(currentStreak(['2026-12-26', '2026-12-27'], '2026-12-28')).toBe(2)
  })
  it('pausa em dias de descanso', () => {
    expect(currentStreak(['2026-12-26', '2026-12-28'], '2026-12-28', [0])).toBe(2)
    expect(currentStreak(['2026-12-26', '2026-12-28'], '2026-12-28')).toBe(1)
  })
  it('guarda o recorde, contando só dias ativos', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-12']
    expect(bestStreak(days)).toBe(3)
    expect(bestStreak(['2026-12-26', '2026-12-28'], [0])).toBe(2)
    expect(bestStreak([])).toBe(0)
  })
  it('é zero sem atividade', () => expect(currentStreak([], '2026-12-28')).toBe(0))
})

describe('totais', () => {
  it('um estorno anula o ganho', () => {
    const gain = { xp: 60, coins: 25, attributes: { vit: 30, dis: 30 }, skillId: 'treino' }
    const undo = { xp: -60, coins: -25, attributes: { vit: -30, dis: -30 }, skillId: 'treino' }
    const totals = computeTotals([gain, undo])
    expect(totals).toMatchObject({ xp: 0, coins: 0, skills: { treino: 0 } })
    expect(totals.attributes.vit).toBe(0)
  })
  it('gastar moedas não tira XP', () => {
    const gain = { xp: 60, coins: 25, attributes: { vit: 60 }, skillId: null }
    const spend = { xp: 0, coins: -20, attributes: {}, skillId: null }
    expect(computeTotals([gain, spend])).toMatchObject({ xp: 60, coins: 5 })
  })
})
