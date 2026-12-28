import { Castle, Check, Coins, Flag, Flame, Gift, Moon, Scale, Sparkles, Sprout, Star, Sunrise, Swords, type LucideIcon } from 'lucide-react'
import type { Achievement } from '../../domain/achievements'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'

export const ACHIEVEMENT_ICONS: Record<Achievement['icon'], LucideIcon> = {
  ...ATTRIBUTE_ICONS,
  flag: Flag, flame: Flame, check: Check, castle: Castle, star: Star, swords: Swords, sparkles: Sparkles,
  gift: Gift, coins: Coins, sunrise: Sunrise, moon: Moon, sprout: Sprout, scale: Scale,
}
