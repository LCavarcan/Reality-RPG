import type { AttributeId } from '../domain/attributes'
import { db as defaultDb, type GameDatabase } from './db'
import { skillSchema, type Skill } from './schema'

export async function createSkill(name: string, attribute: AttributeId, db: GameDatabase = defaultDb): Promise<Skill> {
  const skill = skillSchema.parse({
    id: crypto.randomUUID(), name: name.trim(), attribute, parentId: null, custom: true, updatedAt: Date.now(), deletedAt: null,
  })
  await db.skills.add(skill)
  return skill
}

/** O XP dela continua no nível geral e no atributo. */
export async function deleteSkill(id: string, db: GameDatabase = defaultDb) {
  await db.skills.update(id, { deletedAt: Date.now(), updatedAt: Date.now() })
}
export async function restoreSkill(id: string, db: GameDatabase = defaultDb) {
  await db.skills.update(id, { deletedAt: null, updatedAt: Date.now() })
}
