import { useMemo } from 'react'
import { useGame } from '../../app/GameContext'
import { ACHIEVEMENTS } from '../../domain/achievements'
import { addDays } from '../../domain/days'
import { levelFromXp } from '../../domain/leveling'
import { computeTotals } from '../../domain/progress'
import { AttributeList } from '../../ui/AttributeList'
import { Tabs, useTab } from '../../ui/Tabs'
import { AchievementCard } from './AchievementCard'
import { Radar } from './Radar'
import { SkillTree } from './SkillTree'

const TABS = { atributos: 'Atributos', habilidades: 'Habilidades', conquistas: 'Conquistas' }
const COMPARE_DAYS = 28

export function CharacterPage() {
  const { totals, character } = useGame()
  const tab = useTab(TABS, 'atributos')
  return (
    <main className="mx-auto max-w-5xl px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[34px] [overflow-wrap:anywhere]">{character.name}</h1>
        <span className="hex inline-flex h-11 shrink-0 items-center bg-raised px-4 font-bold">Nível {levelFromXp(totals.xp).level}</span>
      </header>
      <Tabs tabs={TABS} current={tab} />
      {tab === 'atributos' ? <Attributes /> : tab === 'habilidades' ? <SkillTree /> : <Achievements />}
    </main>
  )
}

function Attributes() {
  const { totals, ledger, today } = useGame()
  const before = useMemo(() => {
    const old = ledger.filter((e) => e.day <= addDays(today, -COMPARE_DAYS))
    return old.length > 0 ? computeTotals(old).attributes : null
  }, [ledger, today])
  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-2">
      <Radar now={totals.attributes} before={before} />
      <div><AttributeList attributes={totals.attributes} /><p className="mt-5 text-muted">Cada missão divide o XP entre os atributos ligados a ela. Nenhum atributo diminui com o tempo.</p></div>
    </div>
  )
}

function Achievements() {
  const { stats, unlocks } = useGame()
  const sorted = [...ACHIEVEMENTS].sort((a, b) => (unlocks.get(b.id) ?? 0) - (unlocks.get(a.id) ?? 0))
  return (
    <>
      <p className="my-4">{ACHIEVEMENTS.filter((a) => unlocks.has(a.id)).length} de {ACHIEVEMENTS.length} desbloqueadas</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {sorted.map((a) => <AchievementCard key={a.id} achievement={a} value={a.value(stats)} unlockedAt={unlocks.get(a.id) ?? null} />)}
      </div>
    </>
  )
}
