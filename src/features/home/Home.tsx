import { Flame, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { useGame } from '../../app/GameContext'
import { ATTRIBUTE_IDS, ATTRIBUTES } from '../../domain/attributes'
import { chapterOf, levelFromXp } from '../../domain/leveling'
import { currentStreak } from '../../domain/streak'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { ProgressBar } from '../../ui/ProgressBar'
import { Scene } from '../../ui/Scene'
import { QuestCard } from '../quests/QuestCard'
import { WeekChart } from './WeekChart'

const format = (n: number) => n.toLocaleString('pt-BR')

const BACKUP_REMINDER_MS = 7 * 86_400_000
const OPEN_QUESTS_SHOWN = 4

export function Home() {
  const { character, totals, quests, completions, ledger, settings, today } = useGame()
  const daily = quests.filter((v) => v.quest.type === 'daily' && v.period)
  const isDue = (v: (typeof quests)[number]) => v.quest.type === 'single' && v.quest.dueDay !== null && v.quest.dueDay <= today
  const doneToday = new Set(completions.filter((c) => c.day === today).map((c) => c.questId))
  const forToday = [...daily, ...quests.filter((v) => isDue(v) && (!v.done || doneToday.has(v.quest.id)))].sort((a, b) => Number(a.done) - Number(b.done))
  const open = quests.filter((v) => v.quest.type !== 'daily' && !v.done && !isDue(v))
  const xpByDay = new Map<string, number>()
  for (const entry of ledger) xpByDay.set(entry.day, (xpByDay.get(entry.day) ?? 0) + entry.xp)
  const streak = currentStreak(completions.map((c) => c.day), today, settings.restWeekdays)
  // Conta a partir do primeiro uso, para não cobrar backup de quem acabou de chegar.
  const needsBackup = completions.length > 0 && Date.now() - (settings.lastBackupAt ?? character.createdAt) > BACKUP_REMINDER_MS
  const { level, current, needed, progress } = levelFromXp(totals.xp)
  return (
    <main className="pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="relative isolate h-[clamp(400px,58dvh,520px)] overflow-hidden">
        <Scene level={level} cape={character.cape} />
        <div className="mx-auto flex h-full max-w-5xl flex-col justify-between px-4 pt-[calc(14px+env(safe-area-inset-top))]">
          <div>
            <span className="hex inline-flex h-11 items-center gap-2 bg-wine/85 px-3.5 font-bold">
              <i className="size-3 rotate-45 bg-gold" aria-hidden="true" />
              {format(totals.coins)} <span className="sr-only">moedas</span>
            </span>
          </div>
          <div>
            <div className="flex items-end gap-3.5">
              <b className="font-title text-[76px] leading-[.72] text-bone" aria-label={`Nível ${level}`}>{level}</b>
              <div>
                <h1 className="text-[34px] [overflow-wrap:anywhere]">{character.name}</h1>
                <p>Capítulo {chapterOf(level)}</p>
              </div>
            </div>
            <div className="mt-4 mb-1.5"><ProgressBar value={progress} label="XP para o próximo nível" /></div>
            <div className="flex justify-between"><span>{format(current)} de {format(needed)} XP</span><b>Faltam {format(needed - current)}</b></div>
          </div>
        </div>
      </header>
      <div className="mx-auto mt-7 grid max-w-5xl gap-8 px-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid min-w-0 content-start gap-8">
          {needsBackup && (
            <Link to="/ajustes" className="card block"><b>Que tal um backup?</b><span className="block text-muted">Já faz mais de uma semana. Leva dois toques em Ajustes.</span></Link>
          )}
          <section>
            <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[26px]">Missões de hoje</h2>{forToday.length > 0 && <span>{forToday.filter((v) => v.done).length} de {forToday.length}</span>}</div>
            {forToday.map((v) => <QuestCard key={v.quest.id} view={v} />)}
            {quests.length === 0 ? (
              <div className="card"><h3 className="text-xl">Sua primeira missão espera</h3><p className="mt-1.5 mb-4 text-muted">Comece com algo pequeno que você já queria fazer.</p><Link to="/missoes/nova" className="btn w-full"><Plus aria-hidden="true" />Criar missão</Link></div>
            ) : forToday.length === 0 && <p className="card text-muted">Nada marcado para hoje. Aproveite ou avance em outra missão.</p>}
          </section>
          {open.length > 0 && (
            <section>
              <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[26px]">Em andamento</h2>{open.length > OPEN_QUESTS_SHOWN && <Link to={`/missoes?tipo=${open[OPEN_QUESTS_SHOWN]!.quest.type}`} className="underline underline-offset-4">Mais {open.length - OPEN_QUESTS_SHOWN}</Link>}</div>
              {open.slice(0, OPEN_QUESTS_SHOWN).map((v) => <QuestCard key={v.quest.id} view={v} />)}
            </section>
          )}
        </div>
        <div className="grid min-w-0 content-start gap-8">
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[26px]">Sua semana</h2>{streak > 0 && <span className="flex items-center gap-1.5"><Flame size={20} strokeWidth={1.8} aria-hidden="true" />{streak} {streak === 1 ? 'dia ativo' : 'dias seguidos'}</span>}</div>
          <WeekChart today={today} xpByDay={xpByDay} />
        </section>
        <section>
          <h2 className="mb-3 text-[26px]">Atributos</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-4">
            {ATTRIBUTE_IDS.map((id) => {
              const Icon = ATTRIBUTE_ICONS[id]
              const info = levelFromXp(totals.attributes[id], 'attribute')
              return (
                <div key={id}>
                  <div className="mb-1.5 flex items-center gap-1.5 font-bold">
                    <Icon size={22} strokeWidth={1.8} color={`var(--color-${id})`} aria-hidden="true" />
                    {ATTRIBUTES[id]}
                    <b className="ml-auto text-xl font-extrabold" aria-label={`nível ${info.level}`}>{info.level}</b>
                  </div>
                  <ProgressBar thin value={info.progress} label={`XP de ${ATTRIBUTES[id]}`} color={`var(--color-${id})`} />
                </div>
              )
            })}
          </div>
        </section>
        </div>
      </div>
    </main>
  )
}
