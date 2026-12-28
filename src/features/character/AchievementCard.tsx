import { Lock } from 'lucide-react'
import { RARITIES, type Achievement } from '../../domain/achievements'
import { ProgressBar } from '../../ui/ProgressBar'
import { ACHIEVEMENT_ICONS } from './achievementIcons'

const format = (n: number) => n.toLocaleString('pt-BR')

export function Medal({ achievement, unlocked = true, size = 64 }: { achievement: Achievement; unlocked?: boolean; size?: number }) {
  const Icon = achievement.hidden && !unlocked ? Lock : ACHIEVEMENT_ICONS[achievement.icon]
  return (
    <span className={`medal ${unlocked ? 'text-[#1b1019]' : 'bg-raised text-muted'}`} style={{ width: size, height: size * 1.1, background: unlocked ? RARITIES[achievement.rarity].color : undefined }}>
      <Icon size={size * 0.44} strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}

export function AchievementCard({ achievement: a, value, unlockedAt }: { achievement: Achievement; value: number; unlockedAt: number | null }) {
  const unlocked = unlockedAt !== null
  const secret = a.hidden && !unlocked
  return (
    <article className={`cut grid content-start justify-items-center gap-1.5 px-3 pt-[18px] pb-3.5 text-center leading-tight ${unlocked ? 'bg-panel' : 'bg-[#1e1521]'}`}>
      <Medal achievement={a} unlocked={unlocked} />
      <h3 className="mt-1 text-xl">{secret ? '???' : a.name}</h3>
      <p className="text-[15px] text-muted">{secret ? 'Conquista oculta' : a.description}</p>
      {!unlocked && !secret && a.goal > 1 && (
        <div className="w-full">
          <ProgressBar thin value={value / a.goal} label={`Progresso de ${a.name}`} color="var(--color-bone)" />
          <p className="mt-1 text-[15px]">{format(Math.min(value, a.goal))} de {format(a.goal)}</p>
        </div>
      )}
      <p className="text-[15px] text-muted">{RARITIES[a.rarity].label}{unlocked && `, ${new Date(unlockedAt).toLocaleDateString('pt-BR')}`}</p>
    </article>
  )
}
