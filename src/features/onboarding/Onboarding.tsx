import { useState } from 'react'
import type { CapeId } from '../../data/schema'
import { CharacterForm } from '../../ui/CharacterForm'
import { InstallHint } from '../../ui/InstallHint'
import { Scene } from '../../ui/Scene'
import { ImportBackup } from '../settings/ImportBackup'

export function Onboarding() {
  const [cape, setCape] = useState<CapeId>('ember')
  return (
    <main className="pb-[calc(32px+env(safe-area-inset-bottom))]">
      <div className="relative isolate h-[360px] overflow-hidden">
        <Scene level={1} cape={cape} />
      </div>
      <div className="mx-auto -mt-16 grid max-w-md gap-7 px-4">
        <header className="relative">
          <h1 className="text-[40px]">Sua jornada começa aqui</h1>
          <p className="mt-2 text-muted">O que você faz na vida real move a personagem até a torre.</p>
        </header>
        <InstallHint />
        <CharacterForm cape={cape} submitLabel="Começar a jornada" onCapeChange={setCape} />
        <section>
          <h2 className="mb-2 text-xl">Já tem um backup?</h2>
          <ImportBackup />
        </section>
      </div>
    </main>
  )
}
