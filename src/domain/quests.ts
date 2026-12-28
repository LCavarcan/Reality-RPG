import type { Quest, QuestCompletion } from '../data/schema'
import { DIFFICULTIES, EPIC_STEPS_SHARE, type Difficulty } from './balance'
import { addDays, type DayKey } from './days'
import { periodKey } from './recurrence'

export type QuestType = Quest['type']
export const QUEST_TYPES: Record<QuestType, { one: string; many: string }> = {
  daily: { one: 'Diária', many: 'Diárias' },
  weekly: { one: 'Semanal', many: 'Semanais' },
  monthly: { one: 'Mensal', many: 'Mensais' },
  single: { one: 'Pontual', many: 'Pontuais' },
  epic: { one: 'Grande objetivo', many: 'Grandes objetivos' },
}
export const QUEST_TYPE_IDS = Object.keys(QUEST_TYPES) as QuestType[]

export interface Reward {
  xp: number
  coins: number
}

/** A mesma conclusão tem sempre o mesmo id, até entre versões da missão. */
export const completionId = (seriesId: string, period: string, stepId: string | null) =>
  stepId ? `${seriesId}:step:${stepId}` : `${seriesId}:${period}`

/**
 * Recompensa da próxima etapa de um grande objetivo.
 * A última etapa paga o que falta para o total, então a soma é sempre a da dificuldade.
 */
export function stepReward(difficulty: Difficulty, stepCount: number, earned: Reward, isLast: boolean): Reward {
  const pay = (key: 'xp' | 'coins') => {
    const total = DIFFICULTIES[difficulty][key]
    const left = Math.max(0, total - earned[key])
    return isLast ? left : Math.min(left, Math.floor((total * EPIC_STEPS_SHARE) / stepCount))
  }
  return { xp: pay('xp'), coins: pay('coins') }
}

export interface QuestView {
  quest: Quest
  /** null quando a missão não acontece hoje. */
  period: string | null
  done: boolean
  doneSteps: Set<string>
  /** Etapa que o próximo toque conclui. */
  nextStepId: string | null
  /** O que o próximo toque concede ou, se já concluída, o que concedeu. */
  reward: Reward
  completedAt: number | null
}

export function viewQuest(quest: Quest, active: Map<string, QuestCompletion>, today: DayKey): QuestView {
  const period = periodKey(quest.recurrence, today)
  if (quest.steps.length > 0) {
    const completions = quest.steps.flatMap((s) => active.get(completionId(quest.seriesId, 'once', s.id)) ?? [])
    const doneSteps = new Set(completions.map((c) => c.stepId!))
    const earned = completions.reduce((acc, c) => ({ xp: acc.xp + c.xp, coins: acc.coins + c.coins }), { xp: 0, coins: 0 })
    const pending = quest.steps.filter((s) => !doneSteps.has(s.id))
    return {
      quest,
      period,
      done: pending.length === 0,
      doneSteps,
      nextStepId: pending[0]?.id ?? null,
      reward: pending.length === 0 ? earned : stepReward(quest.difficulty, quest.steps.length, earned, pending.length === 1),
      completedAt: pending.length === 0 ? Math.max(...completions.map((c) => c.completedAt)) : null,
    }
  }
  const completion = period ? active.get(completionId(quest.seriesId, period, null)) : undefined
  const { xp, coins } = completion ?? DIFFICULTIES[quest.difficulty]
  return { quest, period, done: !!completion, doneSteps: new Set(), nextStepId: null, reward: { xp, coins }, completedAt: completion?.completedAt ?? null }
}

/** Versão atual de cada missão: sem as arquivadas e as substituídas por uma edição. */
export const isCurrent = (quest: Quest) => quest.deletedAt === null && quest.status !== 'archived' && quest.endDay === null

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const shortDate = (day: DayKey) => day.split('-').reverse().slice(0, 2).join('/')

export function scheduleLabel(quest: Quest, today: DayKey): string {
  const r = quest.recurrence
  if (r.kind === 'daily') {
    if (r.weekdays.length === 7) return 'Todos os dias'
    if (r.weekdays.length === 5 && !r.weekdays.includes(0) && !r.weekdays.includes(6)) return 'Dias úteis'
    const names = [...r.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS[d])
    const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0]!
    return text.charAt(0).toUpperCase() + text.slice(1)
  }
  if (r.kind === 'weekly') return 'Até domingo'
  if (r.kind === 'monthly') return 'Até o fim do mês'
  if (!quest.dueDay) return 'Sem prazo'
  if (quest.dueDay === today) return 'Para hoje'
  if (quest.dueDay === addDays(today, 1)) return 'Para amanhã'
  return quest.dueDay < today ? `Era para ${shortDate(quest.dueDay)}` : `Até ${shortDate(quest.dueDay)}`
}
