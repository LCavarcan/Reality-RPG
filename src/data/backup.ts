import * as z from 'zod'
import { db as defaultDb, type GameDatabase } from './db'
import { TABLE_NAMES, tableSchemas, type TableName } from './schema'

export const BACKUP_FORMAT = 1
const SNAPSHOTS_TO_KEEP = 3

const headerSchema = z.object({ app: z.literal('reality-rpg'), format: z.number().int().positive() })
const backupSchema = headerSchema.extend({
  exportedAt: z.number().int(),
  data: z.object({
    character: z.array(tableSchemas.character),
    quests: z.array(tableSchemas.quests),
    questCompletions: z.array(tableSchemas.questCompletions),
    ledger: z.array(tableSchemas.ledger),
    skills: z.array(tableSchemas.skills),
    skillUnlocks: z.array(tableSchemas.skillUnlocks),
    achievementUnlocks: z.array(tableSchemas.achievementUnlocks),
    rewards: z.array(tableSchemas.rewards),
    inventoryItems: z.array(tableSchemas.inventoryItems),
    settings: z.array(tableSchemas.settings),
  } satisfies Record<TableName, z.ZodType>),
})
export type Backup = z.infer<typeof backupSchema>

/** Erro com mensagem pronta para aparecer na tela. */
export class BackupError extends Error {}

const tablesOf = (db: GameDatabase) => TABLE_NAMES.map((name) => db.table(name))

export async function createBackup(db: GameDatabase = defaultDb): Promise<Backup> {
  return db.transaction('r', tablesOf(db), async () => {
    const data: Record<string, unknown[]> = {}
    for (const name of TABLE_NAMES) data[name] = await db.table(name).toArray()
    return { app: 'reality-rpg', format: BACKUP_FORMAT, exportedAt: Date.now(), data: data as Backup['data'] }
  })
}

export function parseBackup(text: string): Backup {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new BackupError('Este arquivo não é um backup do Reality RPG.')
  }
  const header = headerSchema.safeParse(json)
  if (!header.success) throw new BackupError('Este arquivo não é um backup do Reality RPG.')
  if (header.data.format > BACKUP_FORMAT) {
    throw new BackupError('Este backup foi feito em uma versão mais nova do app. Atualize e tente de novo.')
  }
  const backup = backupSchema.safeParse(json)
  if (!backup.success) throw new BackupError('O backup está incompleto ou danificado. Nada foi alterado.')
  if (backup.data.data.character.length === 0) throw new BackupError('Este backup não tem nenhuma personagem.')
  return backup.data
}

/** Substitui tudo de uma vez. Se algo falhar no meio, o banco volta ao que era. */
export async function restoreBackup(backup: Backup, db: GameDatabase = defaultDb) {
  const current = await createBackup(db)
  await db.transaction('rw', [...tablesOf(db), db.snapshots], async () => {
    if (current.data.character.length > 0) {
      await db.snapshots.add({ id: crypto.randomUUID(), createdAt: Date.now(), content: JSON.stringify(current) })
      const old = await db.snapshots.orderBy('createdAt').reverse().offset(SNAPSHOTS_TO_KEEP).primaryKeys()
      await db.snapshots.bulkDelete(old)
    }
    for (const name of TABLE_NAMES) {
      await db.table(name).clear()
      await db.table(name).bulkAdd(backup.data[name])
    }
  })
}

export const latestSnapshot = async (db: GameDatabase = defaultDb) =>
  (await db.snapshots.orderBy('createdAt').last()) ?? null
