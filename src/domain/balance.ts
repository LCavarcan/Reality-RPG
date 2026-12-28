/** Todos os números que definem o ritmo do jogo ficam aqui. */
export const DIFFICULTIES = {
  easy: { label: 'Fácil', xp: 10, coins: 5 },
  normal: { label: 'Normal', xp: 25, coins: 10 },
  hard: { label: 'Difícil', xp: 60, coins: 25 },
  epic: { label: 'Épica', xp: 150, coins: 60 },
  legendary: { label: 'Lendária', xp: 400, coins: 150 },
} as const
export type Difficulty = keyof typeof DIFFICULTIES
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as [Difficulty, ...Difficulty[]]

/** Custo do nível n ao n+1 = base × n^expoente. */
export const LEVEL_EXPONENT = 1.3
export const LEVEL_BASE = { character: 80, attribute: 30, skill: 20 } as const

export const LEVELS_PER_CHAPTER = 10

/** Num grande objetivo, esta parte do XP é dividida entre as etapas; o resto é o bônus final. */
export const EPIC_STEPS_SHARE = 0.6
