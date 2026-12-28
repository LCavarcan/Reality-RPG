import { ArrowLeft, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useGame } from '../../app/GameContext'
import { archiveQuest, createQuest, unarchiveQuest, updateQuest, type QuestInput } from '../../data/quests'
import { ATTRIBUTE_IDS, ATTRIBUTES, type AttributeId } from '../../domain/attributes'
import { DIFFICULTIES, DIFFICULTY_IDS } from '../../domain/balance'
import { QUEST_TYPE_IDS, QUEST_TYPES, type QuestView } from '../../domain/quests'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { useCelebration } from '../celebration/CelebrationProvider'

const DAYS = [[1, 'S', 'Segunda'], [2, 'T', 'Terça'], [3, 'Q', 'Quarta'], [4, 'Q', 'Quinta'], [5, 'S', 'Sexta'], [6, 'S', 'Sábado'], [0, 'D', 'Domingo']] as const
const MAX_STEPS = 20

export function QuestFormPage() {
  const { id } = useParams()
  const { quests } = useGame()
  const view = quests.find((v) => v.quest.id === id)
  if (id && !view) return <Navigate to="/missoes" replace />
  return <QuestForm key={id ?? 'nova'} view={view} />
}

function initialInput(view: QuestView | undefined, type: string | null): QuestInput {
  if (!view) {
    return {
      title: '', description: '', type: QUEST_TYPE_IDS.find((t) => t === type) ?? 'daily', difficulty: 'normal',
      attributes: [], skillId: null, dueDay: null, weekdays: [0, 1, 2, 3, 4, 5, 6], steps: [],
    }
  }
  const { quest } = view
  const others = ATTRIBUTE_IDS.filter((a) => quest.attributes[a] && a !== quest.category)
  return {
    title: quest.title, description: quest.description, type: quest.type, difficulty: quest.difficulty,
    attributes: [quest.category, ...others], skillId: quest.skillId, dueDay: quest.dueDay,
    weekdays: quest.recurrence.kind === 'daily' ? quest.recurrence.weekdays : [], steps: quest.steps,
  }
}

function QuestForm({ view }: { view?: QuestView }) {
  const { today, skills: allSkills } = useGame()
  const { notify } = useCelebration()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [input, setInput] = useState(() => initialInput(view, params.get('tipo')))
  const [error, setError] = useState('')
  const set = (changes: Partial<QuestInput>) => { setInput((old) => ({ ...old, ...changes })); setError('') }
  const quest = view?.quest
  const finite = input.type === 'single' || input.type === 'epic'
  const skills = input.attributes.flatMap((a) => allSkills.filter((s) => s.attribute === a))
  // Mexer nas etapas de um objetivo já concluído mudaria o que ele pagou.
  const canEditSteps = input.type === 'epic' && !view?.done

  const toggleAttribute = (attribute: AttributeId) => {
    const has = input.attributes.includes(attribute)
    if (!has && input.attributes.length === 2) return setError('Escolha no máximo dois atributos.')
    const attributes = has ? input.attributes.filter((a) => a !== attribute) : [...input.attributes, attribute]
    const keepSkill = allSkills.some((s) => s.id === input.skillId && attributes.includes(s.attribute))
    set({ attributes, skillId: keepSkill ? input.skillId : null })
  }
  const validate = (value: QuestInput) => {
    if (!value.title.trim()) return 'Dê um nome para a missão.'
    if (value.attributes.length === 0) return 'Escolha pelo menos um atributo.'
    if (value.type === 'daily' && value.weekdays.length === 0) return 'Escolha pelo menos um dia da semana.'
    if (canEditSteps && value.steps.length > 0 && value.steps.every((s) => view?.doneSteps.has(s.id))) return 'Deixe pelo menos uma etapa por concluir.'
    return ''
  }
  const save = async () => {
    const value = { ...input, steps: input.steps.filter((s) => s.title.trim()) }
    const problem = validate(value)
    if (problem) return setError(problem)
    try {
      if (quest) await updateQuest(quest.id, value, today)
      else await createQuest(value, today)
      notify(quest ? 'Missão salva' : 'Missão criada')
      void navigate(`/missoes?tipo=${input.type}`, { replace: true })
    } catch {
      setError('Não foi possível salvar. Tente de novo.')
    }
  }
  const archive = async () => {
    if (!quest) return
    await archiveQuest(quest.id, today)
    notify('Missão excluída. O XP ganho continua.', () => unarchiveQuest(quest))
    void navigate(`/missoes?tipo=${quest.type}`, { replace: true })
  }

  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(48px+env(safe-area-inset-bottom))]">
      <header className="mb-6 flex items-center gap-3">
        <button aria-label="Voltar" className="grid size-11 place-items-center bg-panel" onClick={() => void ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/missoes'))}><ArrowLeft /></button>
        <h1 className="text-[32px]">{quest ? 'Editar missão' : 'Nova missão'}</h1>
      </header>
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); void save() }}>
        <label className="grid gap-1.5 font-bold">O que você vai fazer?
          <input className="field font-normal" value={input.title} maxLength={60} autoComplete="off" enterKeyHint="done" onChange={(e) => set({ title: e.target.value })} />
        </label>
        {!quest && (
          <Choices legend="Tipo">
            {QUEST_TYPE_IDS.map((id) => (
              <label key={id} className="chip"><input type="radio" name="type" className="sr-only" checked={input.type === id} onChange={() => set({ type: id })} />{QUEST_TYPES[id].one}</label>
            ))}
          </Choices>
        )}
        {input.type === 'daily' && (
          <fieldset>
            <legend className="mb-1.5 font-bold">Dias da semana</legend>
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map(([day, letter, name]) => (
                <label key={day} className="chip justify-center px-0!"><input type="checkbox" className="sr-only" aria-label={name} checked={input.weekdays.includes(day)} onChange={(e) => set({ weekdays: e.target.checked ? [...input.weekdays, day] : input.weekdays.filter((d) => d !== day) })} />{letter}</label>
              ))}
            </div>
          </fieldset>
        )}
        {canEditSteps && (
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 font-bold">Etapas</legend>
            <p className="text-[15px] text-muted">Cada etapa dá parte do XP, e a última traz o bônus final. Sem etapas, o objetivo é concluído de uma vez.</p>
            {input.steps.map((step, i) => {
              const done = view?.doneSteps.has(step.id)
              return (
                <div key={step.id} className="flex gap-2">
                  <input className="field" aria-label={`Etapa ${i + 1}`} value={step.title} maxLength={60} onChange={(e) => set({ steps: input.steps.map((s) => (s.id === step.id ? { ...s, title: e.target.value } : s)) })} />
                  {done ? <span className="grid shrink-0 place-items-center px-2 text-[15px] text-muted">Feita</span> : (
                    <button type="button" aria-label={`Remover etapa ${i + 1}`} className="grid size-12 shrink-0 place-items-center bg-raised" onClick={() => set({ steps: input.steps.filter((s) => s.id !== step.id) })}><X /></button>
                  )}
                </div>
              )
            })}
            {input.steps.length < MAX_STEPS && (
              <button type="button" className="btn btn-alt" onClick={() => set({ steps: [...input.steps, { id: crypto.randomUUID(), title: '' }] })}><Plus aria-hidden="true" />Adicionar etapa</button>
            )}
          </fieldset>
        )}
        <Choices legend="Dificuldade">
          {DIFFICULTY_IDS.map((id) => (
            <label key={id} className="chip"><input type="radio" name="difficulty" className="sr-only" checked={input.difficulty === id} onChange={() => set({ difficulty: id })} />{DIFFICULTIES[id].label}, {DIFFICULTIES[id].xp} XP</label>
          ))}
        </Choices>
        <Choices legend="Atributos (um ou dois, o primeiro é a categoria)">
          {ATTRIBUTE_IDS.map((id) => {
            const Icon = ATTRIBUTE_ICONS[id]
            return <label key={id} className="chip"><input type="checkbox" className="sr-only" checked={input.attributes.includes(id)} onChange={() => toggleAttribute(id)} /><Icon size={21} strokeWidth={1.8} aria-hidden="true" />{ATTRIBUTES[id]}</label>
          })}
        </Choices>
        {skills.length > 0 && (
          <label className="grid gap-1.5 font-bold">Habilidade (opcional)
            <select className="field font-normal" value={input.skillId ?? ''} onChange={(e) => set({ skillId: e.target.value || null })}>
              <option value="">Nenhuma</option>
              {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {finite && (
          <label className="grid gap-1.5 font-bold">Prazo (opcional)
            <input type="date" className="field font-normal" value={input.dueDay ?? ''} onChange={(e) => set({ dueDay: e.target.value || null })} />
          </label>
        )}
        <label className="grid gap-1.5 font-bold">Descrição (opcional)
          <textarea className="field py-2.5 font-normal" rows={3} maxLength={500} value={input.description} onChange={(e) => set({ description: e.target.value })} />
        </label>
        {error && <p role="alert" className="text-ember">{error}</p>}
        <button className="btn w-full">{quest ? 'Salvar missão' : 'Criar missão'}</button>
        {quest && <button type="button" className="min-h-11 text-muted underline underline-offset-4" onClick={() => void archive()}>Excluir missão</button>}
      </form>
    </main>
  )
}

function Choices({ legend, children }: { legend: string; children: React.ReactNode }) {
  return <fieldset><legend className="mb-1.5 font-bold">{legend}</legend><div className="flex flex-wrap gap-1.5">{children}</div></fieldset>
}
