import { computeTotals, type Totals } from '../domain/progress'
import { db as defaultDb, type GameDatabase } from './db'
import { characterSchema, type CapeId, type Character, type Settings } from './schema'

const CHARACTER_ID = 'main'
const SETTINGS_ID = 'main'
export const DEFAULT_SETTINGS: Settings = {
  id: SETTINGS_ID,
  dayStartHour: 3,
  restWeekdays: [],
  lastBackupAt: null,
  sound: false,
  updatedAt: 0,
  deletedAt: null,
}

export async function getCharacter(db: GameDatabase = defaultDb): Promise<Character | null> {
  return (await db.character.get(CHARACTER_ID)) ?? null
}

export async function saveCharacter(input: { name: string; cape: CapeId }, db: GameDatabase = defaultDb) {
  await db.transaction('rw', db.character, async () => {
    const now = Date.now()
    const existing = await db.character.get(CHARACTER_ID)
    await db.character.put(
      characterSchema.parse({
        id: CHARACTER_ID,
        name: input.name.trim(),
        cape: input.cape,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      }),
    )
  })
}

export async function getSettings(db: GameDatabase = defaultDb): Promise<Settings> {
  // Ajustes criados em versões novas do app faltam nos dados já gravados.
  return { ...DEFAULT_SETTINGS, ...(await db.settings.get(SETTINGS_ID)) }
}

export async function updateSettings(
  changes: Partial<Pick<Settings, 'dayStartHour' | 'restWeekdays' | 'lastBackupAt' | 'sound'>>,
  db: GameDatabase = defaultDb,
) {
  await db.transaction('rw', db.settings, async () => {
    await db.settings.put({ ...(await getSettings(db)), ...changes, updatedAt: Date.now() })
  })
}

export async function getTotals(db: GameDatabase = defaultDb): Promise<Totals> {
  return computeTotals((await db.ledger.toArray()).filter((entry) => entry.deletedAt === null))
}
