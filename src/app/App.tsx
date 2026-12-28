import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { db } from '../data/db'
import { getCharacter, getTotals } from '../data/repository'
import { Home } from '../features/home/Home'
import { Onboarding } from '../features/onboarding/Onboarding'
import { SettingsPage } from '../features/settings/SettingsPage'
import { UpdatePrompt } from './UpdatePrompt'

export function App() {
  const [error, setError] = useState(false)
  const game = useLiveQuery(async () => {
    try {
      const [character, totals] = await Promise.all([getCharacter(db), getTotals(db)])
      return { character, totals }
    } catch {
      setError(true)
      return undefined
    }
  })
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (error) {
    return (
      <main className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
        <h1 className="text-4xl">Não foi possível abrir seus dados</h1>
        <p className="text-muted">Saia do modo de navegação privada ou feche e abra o app de novo.</p>
      </main>
    )
  }
  if (!game) return null
  return (
    <>
      {game.character ? (
        <Routes>
          <Route index element={<Home character={game.character} totals={game.totals} />} />
          <Route path="ajustes" element={<SettingsPage character={game.character} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <Onboarding />
      )}
      <UpdatePrompt />
    </>
  )
}
