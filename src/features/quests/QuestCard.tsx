import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { useGame } from '../../app/GameContext'
import { ATTRIBUTE_IDS, ATTRIBUTES } from '../../domain/attributes'
import { DIFFICULTIES, DIFFICULTY_IDS } from '../../domain/balance'
import { scheduleLabel, type QuestView } from '../../domain/quests'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { ProgressBar } from '../../ui/ProgressBar'
import { useCelebration } from '../celebration/CelebrationProvider'

export function QuestCard({ view }: { view: QuestView }) {
  const { today } = useGame()
  const { toggle, justDone } = useCelebration()
  const { quest, doneSteps, reward } = view
  const done = view.done || justDone === quest.id
  const rank = DIFFICULTY_IDS.indexOf(quest.difficulty)
  const steps = quest.steps.length
  const next = quest.steps.find((s) => s.id === view.nextStepId)
  return (
    <article className="cut mb-2.5 bg-panel py-3 pr-3.5 pl-4">
      <div className="flex items-center gap-3.5">
        <Link to={`/missoes/${quest.id}`} className="min-w-0 flex-1">
          <h3 className={`mb-1 font-sans text-lg leading-tight font-bold [overflow-wrap:anywhere] ${done ? 'text-muted line-through decoration-1' : ''}`}>{quest.title}</h3>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[15px] text-muted">
            {ATTRIBUTE_IDS.filter((id) => quest.attributes[id]).map((id) => {
              const Icon = ATTRIBUTE_ICONS[id]
              return <span key={id} className="inline-flex items-center gap-1.5"><Icon size={20} strokeWidth={1.8} color={`var(--color-${id})`} aria-hidden="true" />{ATTRIBUTES[id]}</span>
            })}
            <span role="img" aria-label={`Dificuldade ${DIFFICULTIES[quest.difficulty].label}`} className="inline-flex gap-[3px]">
              {DIFFICULTY_IDS.map((id, i) => <i key={id} className={`size-[7px] rotate-45 ${i <= rank ? 'bg-bone' : 'bg-line'}`} />)}
            </span>
            <span>+{reward.xp} XP</span>
            <span>{scheduleLabel(quest, today)}</span>
          </span>
        </Link>
        {view.period && (
          <button className="seal" aria-pressed={done} aria-label={`${done ? 'Desfazer' : next ? `Concluir etapa ${next.title} de` : 'Concluir'} ${quest.title}`} onClick={(e) => void toggle(view, e.currentTarget)}>
            <Check size={26} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      {steps > 0 && (
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer list-none flex-col justify-center gap-1.5 text-[15px] [&::-webkit-details-marker]:hidden">
            <span className="flex justify-between gap-3"><span className="min-w-0 [overflow-wrap:anywhere]">{next ? <>Próxima: <b>{next.title}</b></> : 'Objetivo concluído'}</span><span className="shrink-0 underline underline-offset-4">{doneSteps.size} de {steps}</span></span>
            <ProgressBar thin value={doneSteps.size / steps} label={`Etapas de ${quest.title}`} color="var(--color-bone)" />
          </summary>
          <ul className="mt-2">
            {quest.steps.map((step) => {
              const checked = doneSteps.has(step.id)
              return (
                <li key={step.id}>
                  <button aria-pressed={checked} className="flex min-h-11 w-full items-center gap-3 text-left" onClick={(e) => void toggle(view, e.currentTarget, step.id)}>
                    <span className={`grid size-6 shrink-0 place-items-center border-2 ${checked ? 'border-ember bg-ember text-wine' : 'border-line'}`}>{checked && <Check size={18} strokeWidth={3} aria-hidden="true" />}</span>
                    <span className={`min-w-0 [overflow-wrap:anywhere] ${checked ? 'text-muted line-through decoration-1' : ''}`}>{step.title}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </article>
  )
}
