import { Link } from 'react-router'
import { useGame } from '../../app/GameContext'
import { Tabs, useTab } from '../../ui/Tabs'
import { EvolutionTab } from './EvolutionTab'
import { HistoryTab } from './HistoryTab'

const TABS = { evolucao: 'Evolução', historico: 'Histórico' }

export function ChroniclesPage() {
  const { ledger } = useGame()
  const tab = useTab(TABS, 'evolucao')
  return (
    <main className="mx-auto max-w-5xl px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <h1 className="text-[34px]">Crônicas</h1>
      {ledger.length === 0 ? (
        <div className="card mt-5 max-w-xl"><h2 className="text-xl">Sua história começa na primeira missão</h2><p className="mt-1.5 mb-4 text-muted">Conclua uma missão para ver sua evolução aqui.</p><Link to="/missoes" className="btn w-full">Ver missões</Link></div>
      ) : (
        <><Tabs tabs={TABS} current={tab} />{tab === 'evolucao' ? <EvolutionTab /> : <HistoryTab />}</>
      )}
    </main>
  )
}
