import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useGame } from '../../app/GameContext'
import { deleteReward, restoreReward, saveReward } from '../../data/rewards'
import type { Reward } from '../../data/schema'
import { DIFFICULTIES } from '../../domain/balance'
import { REWARD_ICONS } from '../../ui/rewardIcons'
import { useCelebration } from '../celebration/CelebrationProvider'

export function RewardFormPage() {
  const { id } = useParams()
  const reward = useGame().rewards.find((r) => r.id === id)
  if (id && !reward) return <Navigate to="/mercado" replace />
  return <RewardForm key={id ?? 'nova'} reward={reward} />
}

function RewardForm({ reward }: { reward?: Reward }) {
  const { notify } = useCelebration()
  const navigate = useNavigate()
  const [name, setName] = useState(reward?.name ?? '')
  const [description, setDescription] = useState(reward?.description ?? '')
  const [cost, setCost] = useState(String(reward?.cost ?? 100))
  const [minLevel, setMinLevel] = useState(String(reward?.minLevel ?? 1))
  const [icon, setIcon] = useState(reward?.icon ?? 'gift')
  const [error, setError] = useState('')
  const price = Number(cost)
  const level = Number(minLevel || 1)

  const save = async () => {
    if (!name.trim()) return setError('Dê um nome para a recompensa.')
    if (!Number.isInteger(price) || price < 1) return setError('O preço precisa ser de pelo menos 1 moeda.')
    if (!Number.isInteger(level) || level < 1) return setError('O nível mínimo precisa ser 1 ou mais.')
    try {
      await saveReward({ name, description, cost: price, icon, minLevel: level }, reward?.id)
      notify(reward ? 'Recompensa salva' : 'Recompensa criada')
      void navigate('/mercado', { replace: true })
    } catch {
      setError('Não foi possível salvar. Tente de novo.')
    }
  }
  const remove = async () => {
    if (!reward) return
    await deleteReward(reward.id)
    notify('Recompensa excluída', () => restoreReward(reward.id))
    void navigate('/mercado', { replace: true })
  }
  const digits = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { set(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(48px+env(safe-area-inset-bottom))]">
      <header className="mb-6 flex items-center gap-3">
        <Link to="/mercado" replace aria-label="Voltar" className="grid size-11 shrink-0 place-items-center bg-panel"><ArrowLeft /></Link>
        <h1 className="text-[32px]">{reward ? 'Editar recompensa' : 'Nova recompensa'}</h1>
      </header>
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); void save() }}>
        <label className="grid gap-1.5 font-bold">O que você quer se dar?
          <input className="field font-normal" value={name} maxLength={40} autoComplete="off" onChange={(e) => { setName(e.target.value); setError('') }} />
        </label>
        <label className="grid gap-1.5 font-bold">Preço em moedas
          <input className="field font-normal" inputMode="numeric" value={cost} aria-describedby="price-hint" onChange={digits(setCost)} />
          <span id="price-hint" className="text-[15px] font-normal text-muted">{price > 0 ? `Cerca de ${Math.ceil(price / DIFFICULTIES.normal.coins).toLocaleString('pt-BR')} missões normais.` : 'Uma missão normal rende 10 moedas.'}</span>
        </label>
        <fieldset>
          <legend className="mb-1.5 font-bold">Ícone</legend>
          <div className="grid grid-cols-6 gap-1.5">
            {Object.entries(REWARD_ICONS).map(([key, { label, icon: Icon }]) => (
              <label key={key} className="chip justify-center px-0!"><input type="radio" name="icon" className="sr-only" aria-label={label} checked={icon === key} onChange={() => setIcon(key)} /><Icon size={23} strokeWidth={1.8} aria-hidden="true" /></label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-1.5 font-bold">Nível mínimo
          <input className="field font-normal" inputMode="numeric" value={minLevel} aria-describedby="level-hint" onChange={digits(setMinLevel)} />
          <span id="level-hint" className="text-[15px] font-normal text-muted">{level > 1 ? `Fica trancada na loja até você chegar ao nível ${level}.` : 'No nível 1, já começa liberada.'}</span>
        </label>
        <label className="grid gap-1.5 font-bold">Descrição (opcional)
          <input className="field font-normal" value={description} maxLength={80} autoComplete="off" onChange={(e) => setDescription(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-ember">{error}</p>}
        <button className="btn w-full">{reward ? 'Salvar recompensa' : 'Criar recompensa'}</button>
        {reward && <button type="button" className="min-h-11 text-muted underline underline-offset-4" onClick={() => void remove()}>Excluir recompensa</button>}
      </form>
    </main>
  )
}
