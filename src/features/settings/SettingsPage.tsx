import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { latestSnapshot, parseBackup, restoreBackup } from '../../data/backup'
import { getSettings, updateSettings } from '../../data/repository'
import type { Character } from '../../data/schema'
import { CharacterForm } from '../../ui/CharacterForm'
import { InstallHint } from '../../ui/InstallHint'
import { playNotes, prepareSound } from '../../ui/sound'
import { exportBackup } from './exportBackup'
import { formatDate, ImportBackup } from './ImportBackup'

const REST_DAYS = [[1, 'S', 'segunda'], [2, 'T', 'terça'], [3, 'Q', 'quarta'], [4, 'Q', 'quinta'], [5, 'S', 'sexta'], [6, 'S', 'sábado'], [0, 'D', 'domingo']] as const

export function SettingsPage({ character }: { character: Character }) {
  const settings = useLiveQuery(() => getSettings())
  const snapshot = useLiveQuery(() => latestSnapshot())
  const [message, setMessage] = useState('')
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      setMessage((await action()) === false ? '' : success)
    } catch {
      setMessage('Não deu certo. Tente de novo.')
    }
  }
  if (!settings) return null
  return (
    <main className="mx-auto grid max-w-md gap-8 px-4 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(110px+env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Voltar" className="grid size-11 place-items-center bg-panel"><ArrowLeft /></Link>
        <h1 className="text-[34px]">Ajustes</h1>
      </header>
      <p role="status" className={message ? 'cut bg-bone px-[18px] py-3 font-bold text-wine' : 'sr-only'}>{message}</p>
      <InstallHint />
      <section>
        <h2 className="mb-3 text-[26px]">Personagem</h2>
        <CharacterForm key={character.updatedAt} name={character.name} cape={character.cape} submitLabel="Salvar personagem" onSaved={() => setMessage('Personagem salva.')} />
      </section>
      <section className="grid gap-3">
        <h2 className="text-[26px]">Backup</h2>
        <p className="text-muted">
          Seus dados ficam só neste aparelho. {settings.lastBackupAt ? `Último backup: ${formatDate(settings.lastBackupAt)}.` : 'Você ainda não fez nenhum backup.'}
        </p>
        <button className="btn w-full" onClick={() => void run(exportBackup, 'Backup criado.')}>Fazer backup</button>
        <ImportBackup onRestored={() => setMessage('Backup restaurado.')} />
        {snapshot && (
          <button className="btn btn-alt w-full" onClick={() => void run(() => restoreBackup(parseBackup(snapshot.content)), 'Cópia anterior restaurada.')}>
            Voltar à cópia de {formatDate(snapshot.createdAt)}
          </button>
        )}
      </section>
      {persisted === false && navigator.storage?.persist && (
        <section className="grid gap-3">
          <h2 className="text-[26px]">Proteção dos dados</h2>
          <p className="text-muted">Peça ao navegador para não apagar seus dados quando faltar espaço.</p>
          <button className="btn btn-alt w-full" onClick={() => void navigator.storage.persist().then((ok) => { setPersisted(ok); setMessage(ok ? 'Dados protegidos.' : 'O navegador não permitiu agora. Instalar o app costuma resolver.') })}>Proteger meus dados</button>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-[26px]">Som</h2>
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span className="text-muted">Tocar ao concluir missões e subir de nível. No iPhone, respeita o modo silencioso.</span>
          <input type="checkbox" className="size-7 shrink-0 accent-bone" aria-label="Som" checked={settings.sound} onChange={(e) => { const sound = e.target.checked; if (sound) { prepareSound(); playNotes('quest') } void run(() => updateSettings({ sound }), sound ? 'Som ligado.' : 'Som desligado.') }} />
        </label>
      </section>
      <section>
        <h2 className="mb-3 text-[26px]">Virada do dia</h2>
        <label className="grid gap-1.5">
          <span className="text-muted">Atividades antes desta hora contam para o dia anterior.</span>
          <select className="field" value={settings.dayStartHour} onChange={(e) => void run(() => updateSettings({ dayStartHour: Number(e.target.value) }), 'Virada do dia salva.')}>
            {[0, 1, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{h === 0 ? 'Meia-noite' : `${h}h`}</option>)}
          </select>
        </label>
      </section>
      <section>
        <h2 className="mb-3 text-[26px]">Dias de descanso</h2>
        <p className="mb-2 text-muted">Nestes dias, sua sequência só pausa se você não fizer nada.</p>
        <div className="grid grid-cols-7 gap-1.5">
          {REST_DAYS.map(([day, letter, name]) => (
            <label key={day} className="chip justify-center px-0!">
              <input type="checkbox" className="sr-only" aria-label={`Descanso: ${name}`} checked={settings.restWeekdays.includes(day)} onChange={(e) => { const rest = e.target.checked ? [...settings.restWeekdays, day] : settings.restWeekdays.filter((d) => d !== day); void run(() => updateSettings({ restWeekdays: rest }), 'Dias de descanso salvos.') }} />
              {letter}
            </label>
          ))}
        </div>
      </section>
      <p className="text-[15px] text-muted">Versão {__APP_VERSION__}, de {new Date(__BUILD_TIME__).toLocaleDateString('pt-BR')}</p>
    </main>
  )
}
