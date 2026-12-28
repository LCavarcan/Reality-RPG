import { LEVEL_BASE, LEVEL_EXPONENT, LEVELS_PER_CHAPTER } from './balance'

export type LevelTrack = keyof typeof LEVEL_BASE
export interface LevelInfo {
  level: number
  /** XP já acumulado dentro do nível atual. */
  current: number
  /** XP necessário para completar o nível atual. */
  needed: number
  /** 0 a 1. */
  progress: number
}

export const xpToNext = (level: number, track: LevelTrack = 'character') =>
  Math.round(LEVEL_BASE[track] * level ** LEVEL_EXPONENT)

export function levelFromXp(xp: number, track: LevelTrack = 'character'): LevelInfo {
  let level = 1
  let current = Math.max(0, Math.floor(xp))
  let needed = xpToNext(level, track)
  while (current >= needed) {
    current -= needed
    level += 1
    needed = xpToNext(level, track)
  }
  return { level, current, needed, progress: current / needed }
}

export const chapterOf = (level: number) => Math.floor(level / LEVELS_PER_CHAPTER) + 1
