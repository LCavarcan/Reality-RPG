import { Plus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useGame } from '../../app/GameContext'
import { QUEST_TYPE_IDS, QUEST_TYPES, type QuestType } from '../../domain/quests'
import { QuestCard } from './QuestCard'

const COMPLETED_SHOWN = 10

export function QuestsPage() {
  const { quests } = useGame()
  const [params, setParams] = useSearchParams()
  const type = QUEST_TYPE_IDS.find((id) => id === params.get('tipo')) ?? 'daily'
  const selected = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [type])
  const views = quests.filter((v) => v.quest.type === type)
  const finite = type === 'single' || type === 'epic'
  const open = views.filter((v) => v.period && !(finite && v.done))
  const later = views.filter((v) => !v.period)
  const finished = finite
    ? views.filter((v) => v.done).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)).slice(0, COMPLETED_SHOWN)
    : []
  const list = (title: string, items: typeof views) => items.length > 0 && (
    <section className="mt-6"><h2 className="mb-3 text-[22px]">{title}</h2>{items.map((v) => <QuestCard key={v.quest.id} view={v} />)}</section>
  )
  return (
    <main className="mx-auto max-w-3xl px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[34px]">Missões</h1>
        <Link to={`/missoes/nova?tipo=${type}`} className="btn"><Plus aria-hidden="true" />Criar</Link>
      </header>
      <div className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
        {QUEST_TYPE_IDS.map((id: QuestType) => (
          <button key={id} ref={id === type ? selected : undefined} className="chip shrink-0" aria-pressed={id === type} onClick={() => setParams({ tipo: id }, { replace: true })}>{QUEST_TYPES[id].many}</button>
        ))}
      </div>
      <div className="mt-4">
        {views.length === 0 && (
          <div className="card"><h2 className="text-xl">Nenhuma missão aqui ainda</h2><p className="mt-1.5 text-muted">Toque em Criar para começar.</p></div>
        )}
        {open.map((v) => <QuestCard key={v.quest.id} view={v} />)}
      </div>
      {list('Em outros dias', later)}
      {list('Concluídas', finished)}
    </main>
  )
}
