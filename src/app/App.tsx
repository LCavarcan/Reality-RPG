import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { db } from '../data/db'
import { getCharacter, getSettings } from '../data/repository'
import { computeStats } from '../domain/achievements'
import { ATTRIBUTE_IDS } from '../domain/attributes'
import { computeTotals } from '../domain/progress'
import { isCurrent, viewQuest } from '../domain/quests'
import { BASE_SKILLS } from '../domain/skills'
import { CelebrationProvider } from '../features/celebration/CelebrationProvider'
import { CharacterPage } from '../features/character/CharacterPage'
import { Home } from '../features/home/Home'
import { MarketPage } from '../features/market/MarketPage'
import { RewardFormPage } from '../features/market/RewardFormPage'
import { Onboarding } from '../features/onboarding/Onboarding'
import { QuestFormPage } from '../features/quests/QuestFormPage'
import { QuestsPage } from '../features/quests/QuestsPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { GameContext, type Game } from './GameContext'
import { NavBar } from './NavBar'
import { UpdatePrompt } from './UpdatePrompt'
import { useToday } from './useToday'

const kept = <T extends { deletedAt: number | null }>(rows: T[]) => rows.filter((row) => row.deletedAt === null)

const baseSkills = ATTRIBUTE_IDS.flatMap((attribute) => BASE_SKILLS[attribute].map((skill) => ({ ...skill, attribute, custom: false })))

export function App() {
  const [error, setError] = useState(false)
  const data = useLiveQuery(async () => {
    try {
      const [character, settings, quests, completions, ledger, skills, rewards, inventory, unlocks] = await Promise.all([
        getCharacter(db), getSettings(db), db.quests.toArray(), db.questCompletions.toArray(), db.ledger.toArray(),
        db.skills.toArray(), db.rewards.toArray(), db.inventoryItems.toArray(), db.achievementUnlocks.toArray(),
      ])
      return {
        character, settings, quests: kept(quests), completions: kept(completions), ledger: kept(ledger),
        skills: kept(skills), rewards: kept(rewards), inventory: kept(inventory), unlocks: kept(unlocks),
      }
    } catch {
      setError(true)
      return undefined
    }
  })
  const today = useToday(data?.settings.dayStartHour ?? 0)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const game = useMemo<Game | null>(() => {
    if (!data?.character) return null
    const active = new Map(data.completions.map((c) => [c.id, c]))
    return {
      character: data.character,
      settings: data.settings,
      today,
      totals: computeTotals(data.ledger),
      ledger: data.ledger,
      completions: data.completions,
      quests: data.quests.filter(isCurrent).sort((a, b) => a.createdAt - b.createdAt).map((quest) => viewQuest(quest, active, today)),
      skills: [...baseSkills, ...data.skills.sort((a, b) => a.name.localeCompare(b.name))],
      rewards: data.rewards.sort((a, b) => a.cost - b.cost),
      inventory: data.inventory.sort((a, b) => b.acquiredAt - a.acquiredAt),
      stats: computeStats({ ...data, restWeekdays: data.settings.restWeekdays, today }),
      unlocks: new Map(data.unlocks.map((u) => [u.id, u.unlockedAt])),
    }
  }, [data, today])

  if (error) {
    return (
      <main className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
        <h1 className="text-4xl">Não foi possível abrir seus dados</h1>
        <p className="text-muted">Saia do modo de navegação privada ou feche e abra o app de novo.</p>
      </main>
    )
  }
  if (!data) return null
  return (
    <>
      {game ? (
        <GameContext value={game}>
          <CelebrationProvider>
            <div className="md:pl-26">
              <Routes>
                <Route index element={<Home />} />
                <Route path="missoes" element={<QuestsPage />} />
                <Route path="missoes/nova" element={<QuestFormPage />} />
                <Route path="missoes/:id" element={<QuestFormPage />} />
                <Route path="personagem" element={<CharacterPage />} />
                <Route path="mercado" element={<MarketPage />} />
                <Route path="mercado/nova" element={<RewardFormPage />} />
                <Route path="mercado/:id" element={<RewardFormPage />} />
                <Route path="ajustes" element={<SettingsPage character={game.character} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <NavBar />
          </CelebrationProvider>
        </GameContext>
      ) : (
        <Onboarding />
      )}
      <UpdatePrompt />
    </>
  )
}
