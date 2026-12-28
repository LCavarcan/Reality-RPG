import { useRef, useState } from 'react'
import { BackupError, parseBackup, restoreBackup, type Backup } from '../../data/backup'

export const formatDate = (at: number) => new Date(at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function ImportBackup({ onRestored }: { onRestored?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [error, setError] = useState('')

  const read = async (file: File | undefined) => {
    if (!file) return
    setError('')
    setPending(null)
    try {
      setPending(parseBackup(await file.text()))
    } catch (e) {
      setError(e instanceof BackupError ? e.message : 'Não foi possível ler o arquivo.')
    }
  }
  const restore = async () => {
    if (!pending) return
    try {
      await restoreBackup(pending)
      setPending(null)
      onRestored?.()
    } catch {
      setError('Não foi possível restaurar. Seus dados continuam como estavam.')
    }
  }
  return (
    <div className="grid gap-3">
      <input ref={input} type="file" accept=".json,application/json" className="hidden" aria-label="Arquivo de backup" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
      <button type="button" className="btn btn-alt w-full" onClick={() => input.current?.click()}>Restaurar de um arquivo</button>
      {pending && (
        <div className="card grid gap-3">
          <p>
            Backup de <b>{pending.data.character[0]?.name}</b>, feito em {formatDate(pending.exportedAt)}, com {pending.data.questCompletions.length} conclusões. Ele substitui o que está neste aparelho.
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn flex-1" onClick={() => void restore()}>Substituir</button>
            <button type="button" className="btn btn-alt flex-1" onClick={() => setPending(null)}>Cancelar</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-ember">{error}</p>}
    </div>
  )
}
