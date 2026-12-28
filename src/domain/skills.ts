import type { AttributeId } from './attributes'

/** Habilidades básicas. Os ids ficam gravados nos dados: nunca os altere. */
export const BASE_SKILLS: Record<AttributeId, { id: string; name: string }[]> = {
  int: [
    { id: 'programming', name: 'Programação' },
    { id: 'languages', name: 'Idiomas' },
    { id: 'science', name: 'Ciência' },
    { id: 'reading', name: 'Leitura' },
    { id: 'logic', name: 'Raciocínio lógico' },
  ],
  vit: [
    { id: 'fitness', name: 'Condicionamento físico' },
    { id: 'mobility', name: 'Mobilidade' },
    { id: 'endurance', name: 'Resistência' },
    { id: 'exercise-habit', name: 'Consistência nos exercícios' },
  ],
  dis: [
    { id: 'organization', name: 'Organização' },
    { id: 'routine', name: 'Rotina' },
    { id: 'focus', name: 'Foco' },
  ],
  cri: [
    { id: 'music', name: 'Música' },
    { id: 'writing', name: 'Escrita' },
    { id: 'design', name: 'Design' },
    { id: 'projects', name: 'Desenvolvimento de projetos' },
  ],
  soc: [
    { id: 'friendship', name: 'Amizades' },
    { id: 'communication', name: 'Comunicação' },
    { id: 'family', name: 'Família' },
  ],
  ind: [
    { id: 'finance', name: 'Finanças' },
    { id: 'career', name: 'Carreira' },
    { id: 'practical-life', name: 'Vida prática' },
  ],
}
