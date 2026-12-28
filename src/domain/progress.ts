import { ATTRIBUTE_IDS, type AttributeId, type AttributeWeights } from './attributes'

/** Parte do livro-razão que interessa ao cálculo. Estornos e gastos têm valores negativos. */
export interface ProgressEntry {
  xp: number
  coins: number
  attributes: AttributeWeights
  skillId: string | null
}

export interface Totals {
  xp: number
  coins: number
  attributes: Record<AttributeId, number>
  skills: Record<string, number>
}

/** Níveis, moedas e gráficos saem sempre daqui: nenhum total é guardado no banco. */
export function computeTotals(entries: Iterable<ProgressEntry>): Totals {
  const totals: Totals = {
    xp: 0,
    coins: 0,
    attributes: { int: 0, vit: 0, dis: 0, cri: 0, soc: 0, ind: 0 },
    skills: {},
  }
  for (const entry of entries) {
    totals.xp += entry.xp
    totals.coins += entry.coins
    for (const id of ATTRIBUTE_IDS) totals.attributes[id] += entry.attributes[id] ?? 0
    if (entry.skillId) totals.skills[entry.skillId] = (totals.skills[entry.skillId] ?? 0) + entry.xp
  }
  return totals
}
