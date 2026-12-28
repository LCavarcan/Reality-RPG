import { useState } from 'react'
import { saveCharacter } from '../data/repository'
import { CAPE_IDS, type CapeId } from '../data/schema'
import { CAPES } from './capes'

interface Props {
  name?: string
  cape: CapeId
  submitLabel: string
  onCapeChange?: (cape: CapeId) => void
  onSaved?: () => void
}

export function CharacterForm({ name: initialName = '', cape: initialCape, submitLabel, onCapeChange, onSaved }: Props) {
  const [name, setName] = useState(initialName)
  const [cape, setCape] = useState(initialCape)
  const [error, setError] = useState('')
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!name.trim()) return setError('Escolha um nome para continuar.')
        saveCharacter({ name, cape }).then(onSaved, () => setError('Não foi possível salvar. Tente de novo.'))
      }}
    >
      <label className="grid gap-1.5 font-bold">
        Nome da personagem
        <input className="field font-normal" value={name} maxLength={24} autoComplete="off" onChange={(e) => { setName(e.target.value); setError('') }} />
      </label>
      <fieldset>
        <legend className="mb-1.5 font-bold">Cor da capa</legend>
        <div className="grid grid-cols-4 gap-2">
          {CAPE_IDS.map((id) => (
            <label key={id} className="grid cursor-pointer justify-items-center gap-1 text-[15px] has-focus-visible:outline-3 has-focus-visible:outline-bone">
              <input className="sr-only" type="radio" name="cape" value={id} checked={cape === id} onChange={() => { setCape(id); onCapeChange?.(id) }} />
              <span className={`cut block w-full p-1 ${cape === id ? 'bg-bone' : 'bg-raised'}`}>
                <span className="cut block h-11" style={{ background: `linear-gradient(90deg, ${CAPES[id].light}, ${CAPES[id].dark})` }} />
              </span>
              <span className={cape === id ? 'font-bold' : 'text-muted'}>{CAPES[id].label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-ember">{error}</p>}
      <button className="btn w-full">{submitLabel}</button>
    </form>
  )
}
