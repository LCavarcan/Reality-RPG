import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { db } from '../data/db'
import { getCharacter, getSettings } from '../data/repository'
import { computeTotals } from '../domain/progress'
import { isCurrent, viewQuest } from '../domain/quests'
import { CelebrationProvider } from '../features/celebration/CelebrationProvider'
import { Home } from '../features/home/Home'
import { Onboarding } from '../features/onboarding/Onboarding'
import { QuestFormPage } from '../features/quests/QuestFormPage'
import { QuestsPage } from '../features/quests/QuestsPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { GameContext, type Game } from './GameContext'
import { NavBar } from './NavBar'
import { UpdatePrompt } from './UpdatePrompt'
import { useToday } from './useToday'

const kept = <T extends { deletedAt: number | null }>(rows: T[]) => rows.filter((row) => row.deletedAt === null)

export function App() {
  const [error, setError] = useState(false)
  const data = useLiveQuery(async () => {
    try {
      const [character, settings, quests, completions, ledger] = await Promise.all([
        getCharacter(db), getSettings(db), db.quests.toArray(), db.questCompletions.toArray(), db.ledger.toArray(),
      ])
      return { character, settings, quests: quests.filter(isCurrent), completions: kept(completions), ledger: kept(ledger) }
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
      quests: data.quests.sort((a, b) => a.createdAt - b.createdAt).map((quest) => viewQuest(quest, active, today)),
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
