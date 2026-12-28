import { useMemo, useState } from 'react'
import { useGame } from '../../app/GameContext'
import { ACHIEVEMENTS, RARITIES } from '../../domain/achievements'
import type { AttributeId } from '../../domain/attributes'
import { buildHistory, type HistoryItem, type HistoryKind } from '../../domain/chronicles'
import { addDays, parseDay } from '../../domain/days'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { rewardIcon } from '../../ui/rewardIcons'
import { ACHIEVEMENT_ICONS } from '../character/achievementIcons'

const FILTERS: Record<'all' | HistoryKind, string> = { all: 'Tudo', quest: 'Missões', achievement: 'Conquistas', reward: 'Resgates' }
const PAGE = 40

export function HistoryTab() {
  const { completions, ledger, inventory, unlocks, settings, today } = useGame()
  const [filter, setFilter] = useState<keyof typeof FILTERS>('all')
  const [shown, setShown] = useState(PAGE)
  const items = useMemo(() => buildHistory({ completions, ledger, inventory, unlocks, dayStartHour: settings.dayStartHour }), [completions, ledger, inventory, unlocks, settings.dayStartHour])
  const filtered = filter === 'all' ? items : items.filter((i) => i.kind === filter)
  const days = new Map<string, HistoryItem[]>()
  for (const item of filtered.slice(0, shown)) days.set(item.day, [...(days.get(item.day) ?? []), item])
  const title = (day: string) =>
    day === today ? 'Hoje' : day === addDays(today, -1) ? 'Ontem' : parseDay(day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) })

  return (
    <div className="mt-3 max-w-3xl">
      <div role="group" aria-label="Mostrar" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
        {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((id) => <button key={id} className="chip shrink-0" aria-pressed={id === filter} onClick={() => { setFilter(id); setShown(PAGE) }}>{FILTERS[id]}</button>)}
      </div>
      {filtered.length === 0 && <p className="card mt-5 text-muted">Nada por aqui ainda.</p>}
      {[...days].map(([day, list]) => (
        <section key={day} className="mt-6">
          <h2 className="mb-1 text-[22px] first-letter:uppercase">{title(day)}</h2>
          <ul>{list.map((item) => <Row key={item.id} item={item} />)}</ul>
        </section>
      ))}
      {filtered.length > shown && <button className="btn btn-alt mt-5 w-full" onClick={() => setShown((n) => n + PAGE)}>Mostrar mais</button>}
    </div>
  )
}

function Row({ item }: { item: HistoryItem }) {
  const achievement = item.kind === 'achievement' ? ACHIEVEMENTS.find((a) => a.id === item.icon) : undefined
  const Icon = achievement ? ACHIEVEMENT_ICONS[achievement.icon] : item.kind === 'reward' ? rewardIcon(item.icon) : ATTRIBUTE_ICONS[item.icon as AttributeId]
  const color = achievement ? RARITIES[achievement.rarity].color : item.kind === 'reward' ? 'var(--color-gold)' : `var(--color-${item.icon})`
  return (
    <li className="flex items-center gap-3 border-b border-raised py-2.5">
      <Icon size={23} strokeWidth={1.8} color={color} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]">{item.title}<span className="block text-[15px] text-muted">{achievement ? 'Conquista, ' : item.kind === 'reward' ? 'Resgate, ' : ''}{new Date(item.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></span>
      {item.kind === 'quest' && <b className="shrink-0">+{item.xp} XP</b>}
      {item.kind === 'reward' && <b className="shrink-0">{item.coins} moedas</b>}
    </li>
  )
}
