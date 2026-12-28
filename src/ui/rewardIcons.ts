import { BookOpen, Clapperboard, Coffee, Gamepad2, Gift, Map, Moon, Music, Palette, Shirt, Ticket, Trees, type LucideIcon } from 'lucide-react'

/** As chaves ficam gravadas nas recompensas: não as altere. */
export const REWARD_ICONS: Record<string, { label: string; icon: LucideIcon }> = {
  gift: { label: 'Presente', icon: Gift },
  film: { label: 'Cinema', icon: Clapperboard },
  game: { label: 'Jogo', icon: Gamepad2 },
  book: { label: 'Livro', icon: BookOpen },
  moon: { label: 'Pausa', icon: Moon },
  music: { label: 'Música', icon: Music },
  ticket: { label: 'Evento', icon: Ticket },
  trees: { label: 'Ar livre', icon: Trees },
  map: { label: 'Passeio', icon: Map },
  coffee: { label: 'Café', icon: Coffee },
  palette: { label: 'Arte', icon: Palette },
  shirt: { label: 'Roupa', icon: Shirt },
}
export const rewardIcon = (key: string) => (REWARD_ICONS[key] ?? REWARD_ICONS.gift!).icon
