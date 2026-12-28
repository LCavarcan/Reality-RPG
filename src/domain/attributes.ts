export const ATTRIBUTES = {
  int: 'Inteligência',
  vit: 'Vitalidade',
  dis: 'Disciplina',
  cri: 'Criatividade',
  soc: 'Social',
  ind: 'Independência',
} as const
export type AttributeId = keyof typeof ATTRIBUTES
export const ATTRIBUTE_IDS = Object.keys(ATTRIBUTES) as [AttributeId, ...AttributeId[]]
export type AttributeWeights = Partial<Record<AttributeId, number>>

/**
 * Divide um total inteiro entre os atributos conforme os pesos.
 * A soma das partes é sempre igual ao total: as sobras do arredondamento
 * vão para quem perdeu a maior fração.
 */
export function splitXp(total: number, weights: AttributeWeights): AttributeWeights {
  const entries = ATTRIBUTE_IDS.map((id) => [id, weights[id] ?? 0] as const).filter(([, w]) => w > 0)
  const sum = entries.reduce((acc, [, w]) => acc + w, 0)
  if (sum === 0) return {}
  const parts = entries.map(([id, w]) => {
    const exact = (total * w) / sum
    return { id, value: Math.floor(exact), rest: exact - Math.floor(exact) }
  })
  let left = total - parts.reduce((acc, p) => acc + p.value, 0)
  for (const part of [...parts].sort((a, b) => b.rest - a.rest)) {
    if (left <= 0) break
    part.value += 1
    left -= 1
  }
  return Object.fromEntries(parts.map((p) => [p.id, p.value]))
}
