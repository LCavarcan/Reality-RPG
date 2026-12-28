import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from '../../app/GameContext'
import { completeQuest, undoCompletion, type CompletionResult } from '../../data/quests'
import type { QuestView } from '../../domain/quests'
import { LevelUp } from './LevelUp'

interface Toast {
  id: number
  text: string
  undo?: () => Promise<unknown>
}
interface Celebration {
  notify: (text: string, undo?: () => Promise<unknown>) => void
  /** Conclui a missão (ou a etapa); se já estiver concluída, desfaz. */
  toggle: (view: QuestView, target: Element, stepId?: string) => Promise<void>
}
const CelebrationContext = createContext<Celebration | null>(null)
export const useCelebration = () => useContext(CelebrationContext)!

const TOAST_MS = 3000
const UNDO_TOAST_MS = 6000
const LEVEL_UP_DELAY_MS = 800
/** Um toque duplo acidental não pode concluir e desfazer em seguida. */
const REPEAT_GUARD_MS = 700

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const { today, completions } = useGame()
  const [toast, setToast] = useState<Toast | null>(null)
  const [flights, setFlights] = useState<{ id: number; xp: number; top: number; right: number }[]>([])
  const [levelUps, setLevelUps] = useState<NonNullable<CompletionResult['levelUp']>[]>([])
  const counter = useRef(0)
  const lastTap = useRef(new Map<string, number>())

  const notify = useCallback<Celebration['notify']>((text, undo) => setToast({ id: ++counter.current, text, undo }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? UNDO_TOAST_MS : TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const toggle = useCallback<Celebration['toggle']>(async (view, target, stepId) => {
    const { quest } = view
    const key = `${quest.id}:${stepId ?? ''}`
    if (Date.now() - (lastTap.current.get(key) ?? 0) < REPEAT_GUARD_MS) return
    lastTap.current.set(key, Date.now())
    const box = target.getBoundingClientRect()
    try {
      if (stepId ? view.doneSteps.has(stepId) : view.done) {
        const last = completions
          .filter((c) => c.id.startsWith(`${quest.seriesId}:`) && (stepId ? c.stepId === stepId : quest.steps.length > 0 || c.period === view.period))
          .sort((a, b) => b.completedAt - a.completedAt)[0]
        if (last && (await undoCompletion(last.id))) notify('Conclusão desfeita')
        return
      }
      const result = await completeQuest(quest.id, today, stepId)
      if (!result) return
      const { xp, coins } = result.reward
      const id = ++counter.current
      setFlights((all) => [...all, { id, xp, top: box.top, right: Math.max(12, document.documentElement.clientWidth - box.right) }])
      setTimeout(() => setFlights((all) => all.filter((f) => f.id !== id)), 1300)
      notify(`+${xp} XP e +${coins} moedas`, () => undoCompletion(result.completionId))
      const { levelUp } = result
      if (levelUp) setTimeout(() => setLevelUps((all) => [...all, levelUp]), LEVEL_UP_DELAY_MS)
    } catch {
      notify('Não foi possível salvar. Tente de novo.')
    }
  }, [completions, notify, today])

  const value = useMemo(() => ({ notify, toggle }), [notify, toggle])
  return (
    <CelebrationContext value={value}>
      {children}
      {flights.map((f) => (
        <span key={f.id} aria-hidden="true" className="fly" style={{ top: f.top, right: f.right }}>+{f.xp} XP</span>
      ))}
      <div role="status" className="pointer-events-none fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-20 md:bottom-5 md:left-29">
        {toast && (
          <div key={toast.id} className="cut rise pointer-events-auto mx-auto flex min-h-14 max-w-md items-center gap-3 bg-bone py-1.5 pr-2 pl-[18px] leading-tight font-bold text-wine">
            <span className="flex-1">{toast.text}</span>
            {toast.undo && (
              <button className="min-h-11 px-3 font-extrabold underline underline-offset-4" onClick={() => { void toast.undo?.(); setToast(null) }}>Desfazer</button>
            )}
          </div>
        )}
      </div>
      {levelUps[0] && <LevelUp key={levelUps[0].level} {...levelUps[0]} onClose={() => setLevelUps((all) => all.slice(1))} />}
    </CelebrationContext>
  )
}
