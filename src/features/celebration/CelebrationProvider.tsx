import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from '../../app/GameContext'
import { undoCompletionAndUnlocks, unlockEarned } from '../../data/achievements'
import { completeQuest, type CompletionResult } from '../../data/quests'
import { ACHIEVEMENTS, isEarned } from '../../domain/achievements'
import type { QuestView } from '../../domain/quests'
import { playNotes, prepareSound } from '../../ui/sound'
import { AchievementBanner } from './AchievementBanner'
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
  /** Missão recém-tocada: aparece concluída antes de o histórico ser relido. */
  justDone: string | null
}
const CelebrationContext = createContext<Celebration | null>(null)
export const useCelebration = () => useContext(CelebrationContext)!

const TOAST_MS = 3000
const UNDO_TOAST_MS = 6000
const LEVEL_UP_DELAY_MS = 800
/** Depois da subida de nível, para as duas celebrações não disputarem a tela. */
const ACHIEVEMENT_DELAY_MS = 1100
/** Um toque duplo acidental não pode concluir e desfazer em seguida. */
const REPEAT_GUARD_MS = 700

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const { today, completions, unlocks, stats, settings, totals } = useGame()
  const [toast, setToast] = useState<Toast | null>(null)
  const [flights, setFlights] = useState<{ id: number; xp: number; top: number; right: number }[]>([])
  const [levelUps, setLevelUps] = useState<NonNullable<CompletionResult['levelUp']>[]>([])
  const [unlocked, setUnlocked] = useState<string[]>([])
  const [pendingLevelUps, setPendingLevelUps] = useState(0)
  const [justDone, setJustDone] = useState<string | null>(null)
  const counter = useRef(0)
  const lastTap = useRef(new Map<string, number>())

  const notify = useCallback<Celebration['notify']>((text, undo) => setToast({ id: ++counter.current, text, undo }), [])

  // Vale também para o que já tinha sido feito antes de as conquistas existirem.
  const hasNew = ACHIEVEMENTS.some((a) => !unlocks.has(a.id) && isEarned(a, stats))
  useEffect(() => {
    if (!hasNew) return
    unlockEarned().then((ids) => {
      if (ids.length > 0) setTimeout(() => setUnlocked((all) => [...all, ...ids]), ACHIEVEMENT_DELAY_MS)
    }, () => {})
  }, [hasNew, stats])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? UNDO_TOAST_MS : TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => setJustDone(null), [completions])

  const toggle = useCallback<Celebration['toggle']>(async (view, target, stepId) => {
    const { quest } = view
    const key = `${quest.id}:${stepId ?? ''}`
    if (Date.now() - (lastTap.current.get(key) ?? 0) < REPEAT_GUARD_MS) return
    lastTap.current.set(key, Date.now())
    if (settings.sound) prepareSound()
    const box = target.getBoundingClientRect()
    try {
      if (stepId ? view.doneSteps.has(stepId) : view.done) {
        const last = completions
          .filter((c) => c.id.startsWith(`${quest.seriesId}:`) && (stepId ? c.stepId === stepId : quest.steps.length > 0 || c.period === view.period))
          .sort((a, b) => b.completedAt - a.completedAt)[0]
        if (last && (await undoCompletionAndUnlocks(last.id))) notify('Conclusão desfeita')
        return
      }
      if (!stepId && quest.steps.length === 0) setJustDone(quest.id)
      const result = await completeQuest(quest.id, today, stepId, undefined, totals)
      if (!result) return setJustDone(null)
      const { xp, coins } = result.reward
      const id = ++counter.current
      setFlights((all) => [...all, { id, xp, top: box.top, right: Math.max(12, document.documentElement.clientWidth - box.right) }])
      setTimeout(() => setFlights((all) => all.filter((f) => f.id !== id)), 1300)
      notify(`+${xp} XP e +${coins} moedas`, () => undoCompletionAndUnlocks(result.completionId))
      const { levelUp } = result
      if (settings.sound) playNotes(levelUp ? 'level' : 'quest')
      if (levelUp) {
        setPendingLevelUps((n) => n + 1)
        setTimeout(() => { setPendingLevelUps((n) => n - 1); setLevelUps((all) => [...all, levelUp]) }, LEVEL_UP_DELAY_MS)
      }
    } catch {
      setJustDone(null)
      notify('Não foi possível salvar. Tente de novo.')
    }
  }, [completions, notify, settings.sound, today, totals])

  const closeBanner = useCallback(() => setUnlocked([]), [])
  // Quem desfez a conclusão não deve ver a conquista que saiu junto.
  const announced = useMemo(() => unlocked.filter((id) => unlocks.has(id)), [unlocked, unlocks])
  const value = useMemo(() => ({ notify, toggle, justDone }), [notify, toggle, justDone])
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
      <div role="status">{announced.length > 0 && levelUps.length === 0 && pendingLevelUps === 0 && <AchievementBanner key={announced.join()} ids={announced} onClose={closeBanner} />}</div>
      {levelUps[0] && <LevelUp key={levelUps[0].level} {...levelUps[0]} onClose={() => setLevelUps((all) => all.slice(1))} />}
    </CelebrationContext>
  )
}
