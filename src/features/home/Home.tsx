import { Settings2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Character } from '../../data/schema'
import { ATTRIBUTE_IDS, ATTRIBUTES } from '../../domain/attributes'
import { chapterOf, levelFromXp } from '../../domain/leveling'
import type { Totals } from '../../domain/progress'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'
import { ProgressBar } from '../../ui/ProgressBar'
import { Scene } from '../../ui/Scene'

const format = (n: number) => n.toLocaleString('pt-BR')

export function Home({ character, totals }: { character: Character; totals: Totals }) {
  const { level, current, needed, progress } = levelFromXp(totals.xp)
  return (
    <main className="pb-[calc(40px+env(safe-area-inset-bottom))]">
      <header className="relative isolate h-[clamp(400px,58dvh,520px)] overflow-hidden">
        <Scene level={level} cape={character.cape} />
        <div className="mx-auto flex h-full max-w-5xl flex-col justify-between px-4 pt-[calc(14px+env(safe-area-inset-top))]">
          <div className="flex justify-between">
            <span className="hex inline-flex h-11 items-center gap-2 bg-wine/85 px-3.5 font-bold">
              <i className="size-3 rotate-45 bg-gold" aria-hidden="true" />
              {format(totals.coins)} <span className="sr-only">moedas</span>
            </span>
            <Link to="/ajustes" aria-label="Ajustes" className="hex grid size-11 place-items-center bg-wine/85"><Settings2 /></Link>
          </div>
          <div>
            <div className="flex items-end gap-3.5">
              <b className="font-title text-[76px] leading-[.72] text-bone" aria-label={`Nível ${level}`}>{level}</b>
              <div>
                <h1 className="text-[34px] [overflow-wrap:anywhere]">{character.name}</h1>
                <p>Capítulo {chapterOf(level)}</p>
              </div>
            </div>
            <div className="mt-4 mb-1.5"><ProgressBar value={progress} label="XP para o próximo nível" /></div>
            <div className="flex justify-between"><span>{format(current)} de {format(needed)} XP</span><b>Faltam {format(needed - current)}</b></div>
          </div>
        </div>
      </header>
      <div className="mx-auto mt-7 grid max-w-5xl gap-7 px-4">
        <section>
          <h2 className="mb-3 text-[26px]">Atributos</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-3">
            {ATTRIBUTE_IDS.map((id) => {
              const Icon = ATTRIBUTE_ICONS[id]
              const info = levelFromXp(totals.attributes[id], 'attribute')
              return (
                <div key={id}>
                  <div className="mb-1.5 flex items-center gap-1.5 font-bold">
                    <Icon size={22} strokeWidth={1.8} color={`var(--color-${id})`} aria-hidden="true" />
                    {ATTRIBUTES[id]}
                    <b className="ml-auto text-xl font-extrabold" aria-label={`nível ${info.level}`}>{info.level}</b>
                  </div>
                  <ProgressBar thin value={info.progress} label={`XP de ${ATTRIBUTES[id]}`} color={`var(--color-${id})`} />
                </div>
              )
            })}
          </div>
        </section>
        <section className="card">
          <h2 className="text-xl">As missões estão a caminho</h2>
          <p className="mt-1.5 text-muted">Esta é a primeira versão da jornada. Criar e concluir missões chega na próxima atualização, e sua personagem continua aqui.</p>
        </section>
      </div>
    </main>
  )
}
