import { Lock, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useGame } from '../../app/GameContext'
import { redeemReward, saveReward, setItemUsed, undoRedeem, type RewardInput } from '../../data/rewards'
import type { Reward } from '../../data/schema'
import { levelFromXp } from '../../domain/leveling'
import { Coin, Purse } from '../../ui/Coin'
import { rewardIcon } from '../../ui/rewardIcons'
import { Sheet } from '../../ui/Sheet'
import { Tabs, useTab } from '../../ui/Tabs'
import { useCelebration } from '../celebration/CelebrationProvider'

const TABS = { loja: 'Loja', inventario: 'Inventário', resgates: 'Resgates' }
/** Ideias que não custam dinheiro, para quem abre a loja vazia. */
const SUGGESTIONS: RewardInput[] = [
  { name: 'Sessão de filme em casa', description: 'Com o que você escolher', cost: 60, icon: 'film', minLevel: 1 },
  { name: 'Tarde sem planos', description: 'Só fazer o que der vontade', cost: 80, icon: 'moon', minLevel: 1 },
  { name: 'Passeio em um lugar novo', description: 'Um parque, um bairro, uma trilha', cost: 100, icon: 'trees', minLevel: 1 },
]
const format = (n: number) => n.toLocaleString('pt-BR')
const date = (at: number) => new Date(at).toLocaleDateString('pt-BR')

export function MarketPage() {
  const { totals } = useGame()
  const tab = useTab(TABS, 'loja')
  return (
    <main className="mx-auto max-w-3xl px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between gap-3"><h1 className="text-[34px]">Mercado</h1><Purse coins={totals.coins} /></header>
      <Tabs tabs={TABS} current={tab} />
      <div className="mt-4">{tab === 'loja' ? <Shop /> : tab === 'inventario' ? <Inventory /> : <History />}</div>
    </main>
  )
}

const Item = ({ icon, name, detail, children, to }: { icon: string; name: string; detail: string; children?: React.ReactNode; to?: string }) => {
  const Icon = rewardIcon(icon)
  const body = (
    <>
      <span className="grid size-13 shrink-0 place-items-center bg-raised text-bone"><Icon size={25} strokeWidth={1.8} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><b className="block font-title text-xl leading-tight font-semibold">{name}</b>{detail && <span className="text-[15px] text-muted">{detail}</span>}</span>
    </>
  )
  return (
    <article className="cut mb-2.5 flex items-center gap-3.5 bg-panel px-4 py-3.5">
      {to ? <Link to={to} className="flex min-w-0 flex-1 items-center gap-3.5">{body}</Link> : body}
      {children}
    </article>
  )
}
const Empty = ({ title, text }: { title: string; text: string }) => <div className="card"><h2 className="text-xl">{title}</h2><p className="mt-1.5 text-muted">{text}</p></div>

function Shop() {
  const { rewards, totals, today } = useGame()
  const { notify } = useCelebration()
  const [pending, setPending] = useState<Reward | null>(null)
  const level = levelFromXp(totals.xp).level
  const redeem = async (reward: Reward) => {
    setPending(null)
    try {
      const item = await redeemReward(reward.id, today)
      if (item) notify(`${reward.name} está no inventário`, () => undoRedeem(item.id))
    } catch {
      notify('Não foi possível resgatar. Tente de novo.')
    }
  }
  return (
    <>
      {rewards.map((r) => {
        const locked = level < r.minLevel
        const missing = r.cost - totals.coins
        return (
          <Item key={r.id} icon={r.icon} name={r.name} to={`/mercado/${r.id}`} detail={locked ? `Desbloqueia no nível ${r.minLevel}` : missing > 0 ? `Faltam ${format(missing)} moedas` : r.description}>
            <button className="btn shrink-0 px-4!" disabled={locked || missing > 0} aria-label={`Resgatar ${r.name} por ${r.cost} moedas`} onClick={() => setPending(r)}>{locked ? <Lock size={16} aria-hidden="true" /> : <Coin />}{format(r.cost)}</button>
          </Item>
        )
      })}
      {rewards.length === 0 && (
        <section>
          <h2 className="mb-1.5 text-[22px]">Monte sua loja</h2>
          <p className="mb-4 text-muted">Cadastre coisas que você adoraria se dar. Se quiser, comece por estas, que não custam dinheiro:</p>
          {SUGGESTIONS.map((s) => (
            <Item key={s.name} icon={s.icon} name={s.name} detail={`${s.cost} moedas`}><button className="btn btn-alt shrink-0 px-4!" aria-label={`Adicionar ${s.name}`} onClick={() => void saveReward(s).then(() => notify('Recompensa adicionada'))}>Adicionar</button></Item>
          ))}
        </section>
      )}
      <Link to="/mercado/nova" className="btn mt-3 w-full"><Plus aria-hidden="true" />Criar recompensa</Link>
      <p className="mt-4 text-[15px] text-muted">Recompensas são extras. Comida, sono e saúde não precisam ser conquistados.</p>
      {pending && (
        <Sheet title={`Resgatar ${pending.name}?`} onClose={() => setPending(null)}>
          <p className="mt-2.5 mb-5">Custa {format(pending.cost)} moedas. Você fica com {format(totals.coins - pending.cost)}.</p>
          <div className="flex gap-2"><button className="btn flex-1" onClick={() => void redeem(pending)}>Resgatar</button><button className="btn btn-alt flex-1" onClick={() => setPending(null)}>Cancelar</button></div>
        </Sheet>
      )}
    </>
  )
}

function Inventory() {
  const { inventory } = useGame()
  const { notify } = useCelebration()
  const ready = inventory.filter((i) => i.usedAt === null)
  if (ready.length === 0) return <Empty title="Inventário vazio" text="O que você resgatar na loja fica guardado aqui até usar." />
  return ready.map((i) => (
    <Item key={i.id} icon={i.icon} name={i.name} detail={`Resgatado em ${date(i.acquiredAt)}`}>
      <button className="btn shrink-0" aria-label={`Usar ${i.name}`} onClick={() => void setItemUsed(i.id, true).then(() => notify('Aproveite!', () => setItemUsed(i.id, false)))}>Usar</button>
    </Item>
  ))
}

function History() {
  const { inventory } = useGame()
  if (inventory.length === 0) return <Empty title="Nenhum resgate ainda" text="Tudo o que você trocar na loja fica registrado aqui." />
  return inventory.map((i) => (
    <Item key={i.id} icon={i.icon} name={i.name} detail={`Resgatado em ${date(i.acquiredAt)}${i.usedAt ? `, usado em ${date(i.usedAt)}` : ''}`}><b className="flex shrink-0 items-center gap-2"><Coin />{format(i.cost)}</b></Item>
  ))
}
