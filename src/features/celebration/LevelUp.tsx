import { Flag } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { ATTRIBUTES, type AttributeId } from '../../domain/attributes'
import { LEVELS_PER_CHAPTER } from '../../domain/balance'
import { chapterOf } from '../../domain/leveling'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'

interface Props {
  level: number
  attributes: { id: AttributeId; level: number }[]
  onClose: () => void
}

export function LevelUp({ level, attributes, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const newChapter = level % LEVELS_PER_CHAPTER === 0
  const nextMark = (Math.floor(level / LEVELS_PER_CHAPTER) + 1) * LEVELS_PER_CHAPTER
  return (
    <dialog ref={dialog} aria-labelledby="level-up" onClose={onClose} className="level-up m-0 h-full max-h-none w-full max-w-none place-items-center bg-[#5e1f38] text-center text-ink open:grid">
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
        {Array.from({ length: 18 }, (_, i) => <path key={i} d="M200 330L-50-400h100z" fill="#7d2c46" transform={`rotate(${i * 20} 200 330)`} />)}
      </svg>
      <div className="relative w-full max-w-md px-6 py-[calc(24px+env(safe-area-inset-bottom))]">
        <h2 id="level-up" className="text-[38px]">Você subiu de nível</h2>
        <p className="pop my-8 font-title text-[190px] leading-[.8] font-bold text-bone">{level}</p>
        <p>{newChapter ? `Começa o capítulo ${chapterOf(level)} da sua jornada.` : level <= 20 ? 'A torre ficou mais perto no horizonte.' : 'Sua jornada continua.'}</p>
        <ul className="my-6 text-left">
          {attributes.map(({ id, level: reached }) => {
            const Icon = ATTRIBUTE_ICONS[id]
            return <li key={id} className="flex items-center gap-3 border-t border-[#a04d69] py-3"><Icon size={24} strokeWidth={1.8} aria-hidden="true" /><span><b>{ATTRIBUTES[id]}</b> chegou ao nível {reached}</span></li>
          })}
          <li className="flex items-center gap-3 border-t border-[#a04d69] py-3"><Flag size={24} strokeWidth={1.8} aria-hidden="true" /><span><b>Próximo marco: nível {nextMark}</b><br />Um novo capítulo da jornada</span></li>
        </ul>
        <button className="btn w-full" autoFocus onClick={() => dialog.current?.close()}>Continuar jornada</button>
      </div>
    </dialog>
  )
}
