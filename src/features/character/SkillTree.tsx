import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useGame } from '../../app/GameContext'
import { createSkill, deleteSkill, restoreSkill } from '../../data/skills'
import { ATTRIBUTE_IDS, ATTRIBUTES, type AttributeId } from '../../domain/attributes'
import { levelFromXp } from '../../domain/leveling'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { ProgressBar } from '../../ui/ProgressBar'
import { useCelebration } from '../celebration/CelebrationProvider'

/** Mais que isso não cabe em volta do atributo no celular. */
const MAX_SKILLS = 8

const position = (index: number, count: number) => {
  const angle = (index * 2 * Math.PI) / count - Math.PI / 2
  return { x: 50 + 34 * Math.cos(angle), y: 47 + 36 * Math.sin(angle) }
}

export function SkillTree() {
  const { totals, skills, quests } = useGame()
  const { notify } = useCelebration()
  const [attribute, setAttribute] = useState<AttributeId>('int')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const list = skills.filter((s) => s.attribute === attribute)
  const selected = list.find((s) => s.id === selectedId) ?? list[0]!
  const xpOf = (id: string) => totals.skills[id] ?? 0
  const info = levelFromXp(xpOf(selected.id), 'skill')
  const started = xpOf(selected.id) > 0
  const linked = quests.filter((v) => v.quest.skillId === selected.id && !v.done)
  const color = `var(--color-${attribute})`

  const add = async () => {
    const value = name.trim()
    if (!value) return setError('Dê um nome para a habilidade.')
    if (list.some((s) => s.name.toLowerCase() === value.toLowerCase())) return setError('Essa habilidade já existe aqui.')
    try {
      setSelectedId((await createSkill(value, attribute)).id)
      setName('')
      notify('Habilidade criada')
    } catch {
      setError('Não foi possível salvar. Tente de novo.')
    }
  }
  return (
    <div className="mt-3 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="min-w-0">
        <div className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          {ATTRIBUTE_IDS.map((id) => {
            const Icon = ATTRIBUTE_ICONS[id]
            return <button key={id} className="chip shrink-0" aria-pressed={id === attribute} onClick={(e) => { setAttribute(id); setSelectedId(null); setError(''); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }) }}><Icon size={21} strokeWidth={1.8} aria-hidden="true" />{ATTRIBUTES[id]}</button>
          })}
        </div>
        <div className="cut relative h-[400px] bg-panel">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
            {list.map((skill, i) => {
              const { x, y } = position(i, list.length)
              return <path key={skill.id} d={`M50 47L${x} ${y}`} stroke={xpOf(skill.id) > 0 ? color : 'var(--color-line)'} strokeWidth="3" vectorEffect="non-scaling-stroke" />
            })}
          </svg>
          <span className="diamond absolute size-20 -translate-1/2 bg-bone text-3xl font-extrabold text-wine" style={{ left: '50%', top: '47%' }} aria-label={`${ATTRIBUTES[attribute]}, nível ${levelFromXp(totals.attributes[attribute], 'attribute').level}`}>{levelFromXp(totals.attributes[attribute], 'attribute').level}</span>
          {list.map((skill, i) => {
            const { x, y } = position(i, list.length)
            const on = xpOf(skill.id) > 0
            const level = levelFromXp(xpOf(skill.id), 'skill').level
            return (
              <button key={skill.id} aria-pressed={skill.id === selected.id} aria-label={`${skill.name}, ${on ? `nível ${level}` : 'não iniciada'}`} onClick={() => setSelectedId(skill.id)} className="absolute w-[104px] -translate-x-1/2" style={{ left: `${x}%`, top: `calc(${y}% - 28px)` }}>
                <span className={`diamond mx-auto size-14 text-xl font-extrabold ${on ? 'text-[#150d17]' : 'bg-raised text-muted'}`} style={on ? { background: color } : undefined}>{on ? level : <Plus size={20} aria-hidden="true" />}</span>
                <span className={`mx-auto mt-0.5 block w-fit max-w-full bg-panel px-1 text-center text-[14px] leading-tight font-bold [overflow-wrap:anywhere] ${skill.id === selected.id ? 'underline decoration-2 underline-offset-4' : ''}`}>{skill.name}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-5">
        <section className="card">
          <h2 className="text-[26px] [overflow-wrap:anywhere]">{selected.name}</h2>
          <p className="mt-1 mb-4 text-muted">{started ? `Nível ${info.level}` : 'Ainda não iniciada'}</p>
          <ProgressBar thin value={started ? info.progress : 0} label={`XP de ${selected.name}`} color={color} />
          <p className="mt-2">{started ? `${info.current} de ${info.needed} XP para o próximo nível` : 'Escolha esta habilidade ao criar uma missão para começar.'}</p>
          {linked.length > 0 && <p className="mt-2 text-muted [overflow-wrap:anywhere]">Evolui com: {linked.map((v) => v.quest.title).join(', ')}.</p>}
          {selected.custom && (
            <button className="mt-2 min-h-11 text-muted underline underline-offset-4" onClick={() => { void deleteSkill(selected.id).then(() => notify('Habilidade excluída. O XP geral continua.', () => restoreSkill(selected.id))) }}>Excluir habilidade</button>
          )}
        </section>
        {list.length < MAX_SKILLS ? (
          <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
            <label className="grid gap-1.5 font-bold">Nova habilidade de {ATTRIBUTES[attribute]}
              <input className="field font-normal" value={name} maxLength={24} autoComplete="off" onChange={(e) => { setName(e.target.value); setError('') }} />
            </label>
            {error && <p role="alert" className="text-ember">{error}</p>}
            <button className="btn btn-alt"><Plus aria-hidden="true" />Criar habilidade</button>
          </form>
        ) : <p className="text-muted">Este atributo já tem o máximo de {MAX_SKILLS} habilidades.</p>}
      </div>
    </div>
  )
}
