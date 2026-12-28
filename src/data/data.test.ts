import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { BackupError, createBackup, latestSnapshot, parseBackup, restoreBackup } from './backup'
import { GameDatabase } from './db'
import { getCharacter, getSettings, getTotals, saveCharacter, updateSettings } from './repository'
import type { LedgerEntry } from './schema'

let db: GameDatabase
beforeEach(() => {
  db = new GameDatabase(`teste-${crypto.randomUUID()}`)
})

const gain: LedgerEntry = {
  id: 'g1', kind: 'gain', xp: 100, coins: 10, attributes: { int: 100 }, skillId: null,
  sourceType: 'quest', sourceId: 'q1', day: '2026-12-28', at: 1, updatedAt: 1, deletedAt: null,
}

describe('repositório', () => {
  it('mantém a data de criação ao editar a personagem', async () => {
    await saveCharacter({ name: ' Lua ', cape: 'ember' }, db)
    const created = await getCharacter(db)
    await saveCharacter({ name: 'Sol', cape: 'moss' }, db)
    expect(created?.name).toBe('Lua')
    expect(await getCharacter(db)).toMatchObject({ name: 'Sol', cape: 'moss', createdAt: created?.createdAt })
  })
  it('recusa nome vazio', async () => {
    await expect(saveCharacter({ name: '  ', cape: 'ember' }, db)).rejects.toThrow()
  })
  it('altera só o ajuste pedido', async () => {
    await updateSettings({ dayStartHour: 5 }, db)
    await updateSettings({ lastBackupAt: 10 }, db)
    expect(await getSettings(db)).toMatchObject({ dayStartHour: 5, lastBackupAt: 10 })
  })
  it('ignora lançamentos excluídos', async () => {
    await db.ledger.bulkAdd([gain, { ...gain, id: 'g2', deletedAt: 5 }])
    expect((await getTotals(db)).xp).toBe(100)
  })
})

describe('backup', () => {
  it('vai e volta sem perder nada', async () => {
    await saveCharacter({ name: 'Lua', cape: 'dusk' }, db)
    await db.ledger.add(gain)
    const backup = await createBackup(db)
    const other = new GameDatabase(`destino-${crypto.randomUUID()}`)
    await restoreBackup(parseBackup(JSON.stringify(backup)), other)
    expect((await createBackup(other)).data).toEqual(backup.data)
    expect(await latestSnapshot(other)).toBeNull()
  })
  it('guarda os dados anteriores antes de substituir, no máximo três vezes', async () => {
    await saveCharacter({ name: 'Antes', cape: 'ember' }, db)
    const before = await createBackup(db)
    await saveCharacter({ name: 'Depois', cape: 'ember' }, db)
    await restoreBackup(before, db)
    expect((await getCharacter(db))?.name).toBe('Antes')
    expect(parseBackup((await latestSnapshot(db))!.content).data.character[0]?.name).toBe('Depois')
    for (let i = 0; i < 4; i++) await restoreBackup(before, db)
    expect(await db.snapshots.count()).toBe(3)
  })
  it('recusa arquivos inválidos', async () => {
    await saveCharacter({ name: 'Lua', cape: 'ember' }, db)
    const good = await createBackup(db)
    expect(() => parseBackup('oi')).toThrow(BackupError)
    expect(() => parseBackup('{"app":"outro"}')).toThrow(BackupError)
    expect(() => parseBackup(JSON.stringify({ ...good, format: 99 }))).toThrow(/mais nova/)
    expect(() => parseBackup(JSON.stringify({ ...good, data: { ...good.data, ledger: [{ id: 'x' }] } }))).toThrow(/danificado/)
  })
  it('desfaz tudo se a gravação falhar no meio', async () => {
    await saveCharacter({ name: 'Lua', cape: 'ember' }, db)
    const backup = await createBackup(db)
    backup.data.character[0]!.name = 'Outra'
    backup.data.ledger = [gain, gain]
    await expect(restoreBackup(backup, db)).rejects.toThrow()
    expect((await getCharacter(db))?.name).toBe('Lua')
    expect(await db.ledger.count()).toBe(0)
  })
})
