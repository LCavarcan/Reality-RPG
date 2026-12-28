import { Flame, Plus, Settings2 } from 'lucide-react'
import { Link } from 'react-router'
import { useGame } from '../../app/GameContext'
import { ACHIEVEMENTS } from '../../domain/achievements'
import { chapterOf, levelFromXp } from '../../domain/leveling'
import { currentStreak } from '../../domain/streak'
import { AttributeList } from '../../ui/AttributeList'
import { Purse } from '../../ui/Coin'
import { ProgressBar } from '../../ui/ProgressBar'
import { rewardIcon } from '../../ui/rewardIcons'
import { Scene } from '../../ui/Scene'
import { AchievementCard } from '../character/AchievementCard'
import { ACHIEVEMENT_ICONS } from '../character/achievementIcons'
import { QuestCard } from '../quests/QuestCard'
import { WeekChart } from './WeekChart'

const format = (n: number) => n.toLocaleString('pt-BR')

const BACKUP_REMINDER_MS = 7 * 86_400_000
const OPEN_QUESTS_SHOWN = 4

export function Home() {
  const { character, totals, quests, completions, ledger, settings, today, stats, unlocks, rewards } = useGame()
  const daily = quests.filter((v) => v.quest.type === 'daily' && v.period)
  const isDue = (v: (typeof quests)[number]) => v.quest.type === 'single' && v.quest.dueDay !== null && v.quest.dueDay <= today
  const doneToday = new Set(completions.filter((c) => c.day === today).map((c) => c.questId))
  const forToday = [...daily, ...quests.filter((v) => isDue(v) && (!v.done || doneToday.has(v.quest.id)))].sort((a, b) => Number(a.done) - Number(b.done))
  const open = quests.filter((v) => v.quest.type !== 'daily' && !v.done && !isDue(v))
  const xpByDay = new Map<string, number>()
  for (const entry of ledger) xpByDay.set(entry.day, (xpByDay.get(entry.day) ?? 0) + entry.xp)
  const streak = currentStreak(completions.map((c) => c.day), today, settings.restWeekdays)
  const { level, current, needed, progress } = levelFromXp(totals.xp)
  const recent = ACHIEVEMENTS.filter((a) => unlocks.has(a.id)).sort((a, b) => unlocks.get(b.id)! - unlocks.get(a.id)!).slice(0, 2)
  const nextAchievement = ACHIEVEMENTS.filter((a) => !a.hidden && !unlocks.has(a.id) && a.goal > 1 && a.value(stats) > 0)
    .sort((a, b) => b.value(stats) / b.goal - a.value(stats) / a.goal)[0]
  const available = rewards.filter((r) => r.minLevel <= level)
  // A próxima que ainda falta juntar; se já dá para todas, a mais cara.
  const nextReward = available.find((r) => r.cost > totals.coins) ?? available.at(-1)
  const upcoming = [
    ...(nextAchievement ? [{ name: nextAchievement.name, to: '/personagem?aba=conquistas', icon: ACHIEVEMENT_ICONS[nextAchievement.icon], value: nextAchievement.value(stats), goal: nextAchievement.goal, color: 'var(--color-bone)' }] : []),
    ...(nextReward ? [{ name: nextReward.name, to: '/mercado', icon: rewardIcon(nextReward.icon), value: totals.coins, goal: nextReward.cost, color: 'var(--color-gold)' }] : []),
  ]
  // Conta a partir do primeiro uso, para não cobrar backup de quem acabou de chegar.
  const needsBackup = completions.length > 0 && Date.now() - (settings.lastBackupAt ?? character.createdAt) > BACKUP_REMINDER_MS
  return (
    <main className="pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="relative isolate h-[clamp(400px,58dvh,520px)] overflow-hidden">
        <Scene level={level} cape={character.cape} />
        <div className="mx-auto flex h-full max-w-5xl flex-col justify-between px-4 pt-[calc(14px+env(safe-area-inset-top))]">
          <div className="flex justify-between">
            <Link to="/mercado" aria-label="Abrir o mercado"><Purse coins={totals.coins} /></Link>
            <Link to="/ajustes" aria-label="Ajustes" className="hex grid size-11 place-items-center bg-wine/85"><Settings2 /></Link>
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
          <AttributeList attributes={totals.attributes} />
        </section>
        {upcoming.length > 0 && (
          <section>
            <h2 className="mb-1 text-[26px]">Perto de desbloquear</h2>
            {upcoming.map((u) => (
              <Link key={u.name} to={u.to} className="flex items-center gap-3 border-b border-raised py-3">
                <u.icon size={24} strokeWidth={1.8} className="shrink-0 text-bone" aria-hidden="true" />
                <span className="min-w-0 flex-1"><b className="mb-1.5 block [overflow-wrap:anywhere]">{u.name}</b><ProgressBar thin value={u.value / u.goal} label={`Progresso de ${u.name}`} color={u.color} /></span>
                <span className="shrink-0 text-[15px]">{u.value >= u.goal ? 'Já dá para resgatar' : `${format(Math.max(0, u.value))} de ${format(u.goal)}`}</span>
              </Link>
            ))}
          </section>
        )}
        {recent.length > 0 && (
          <section>
            <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[26px]">Conquistas recentes</h2><Link to="/personagem?aba=conquistas" className="underline underline-offset-4">Ver todas</Link></div>
            <div className="grid grid-cols-2 gap-3">{recent.map((a) => <AchievementCard key={a.id} achievement={a} value={a.goal} unlockedAt={unlocks.get(a.id)!} />)}</div>
          </section>
        )}
        </div>
      </div>
    </main>
  )
}
