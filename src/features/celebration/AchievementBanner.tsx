import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { ACHIEVEMENTS, RARITIES } from '../../domain/achievements'
import { Medal } from '../character/AchievementCard'

const RANK = Object.keys(RARITIES)
const VISIBLE_MS = 4500

export function AchievementBanner({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const navigate = useNavigate()
  useEffect(() => {
    const timer = setTimeout(onClose, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [onClose])
  // Várias de uma vez: a mais rara dá nome ao aviso.
  const achievement = ACHIEVEMENTS.filter((a) => ids.includes(a.id)).sort((a, b) => RANK.indexOf(b.rarity) - RANK.indexOf(a.rarity))[0]
  if (!achievement) return null
  return (
    <button className="cut drop fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-20 mx-auto flex max-w-md items-center gap-3.5 bg-bone px-4 py-2.5 text-left leading-tight text-wine" onClick={() => { onClose(); void navigate('/personagem?aba=conquistas') }}>
      <Medal achievement={achievement} size={46} />
      <span><span className="block text-[15px]">{ids.length > 1 ? 'Conquistas desbloqueadas' : 'Conquista desbloqueada'}</span><b className="font-title text-xl">{ids.length > 1 ? `${achievement.name} e mais ${ids.length - 1}` : achievement.name}</b></span>
    </button>
  )
}
