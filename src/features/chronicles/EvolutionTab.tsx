import { useMemo, useState } from 'react'
import { useGame } from '../../app/GameContext'
import { completionRates, computeEvolution, RANGES, type BucketStats, type RangeId, type Rate } from '../../domain/chronicles'
import { currentStreak } from '../../domain/streak'
import { ProgressBar } from '../../ui/ProgressBar'
import { AttributeTrends, LevelLine, XpBars } from './charts'
import { Plot } from './Plot'

const format = (n: number) => n.toLocaleString('pt-BR')
const percent = ({ done, expected }: Rate) => Math.round((done / expected) * 100)
const RATE_LABELS = { daily: 'Diárias', weekly: 'Semanais', monthly: 'Mensais' } as const

export function EvolutionTab() {
  const { ledger, completions, allQuests, today, stats, settings } = useGame()
  const [range, setRange] = useState<RangeId>('semana')
  const [picked, setPicked] = useState<number | null>(null)
  const evolution = useMemo(() => computeEvolution(ledger, completions, range, today), [ledger, completions, range, today])
  const { buckets } = evolution
  const rates = useMemo(() => completionRates(allQuests, completions, buckets[0]!.from, today), [allQuests, completions, buckets, today])
  const streak = useMemo(() => currentStreak(completions.map((c) => c.day), today, settings.restWeekdays), [completions, today, settings.restWeekdays])
  const selected = picked ?? buckets.length - 1
  const point = buckets[selected]!
  const all = Object.values(rates).reduce((a, b) => ({ done: a.done + b.done, expected: a.expected + b.expected }), { done: 0, expected: 0 })
  const levelText = (b: BucketStats) => `Nível ${Math.floor(b.level)}`

  return (
    <div className="mt-3 grid gap-9">
      <div role="group" aria-label="Período" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
        {(Object.keys(RANGES) as RangeId[]).map((id) => (
          <button key={id} className="chip shrink-0" aria-pressed={id === range} onClick={() => { setRange(id); setPicked(null) }}>{RANGES[id]}</button>
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-5 md:grid-cols-4">
        <Kpi label="XP ganho" value={format(evolution.xp)} />
        <Kpi label="Missões e etapas" value={format(evolution.quests)} />
        <Kpi label="Do combinado, feito" value={all.expected > 0 ? `${percent(all)}%` : '–'} />
        <Kpi label={`Dias seguidos (recorde ${stats.bestStreak})`} value={String(streak)} />
      </dl>
      <div className="grid gap-9 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-[26px]">XP por período</h2>
          <div className="card">
            <p className="mb-3"><b className="font-title text-2xl">{format(point.xp)} XP</b> <span className="text-muted">{point.title}</span></p>
            <Plot label="XP por período" buckets={buckets} selected={selected} onSelect={setPicked} height={170} valueText={(b) => `${format(b.xp)} XP`}><XpBars buckets={buckets} selected={selected} /></Plot>
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-[26px]">Evolução de nível</h2>
          <div className="card">
            <p className="mb-3"><b className="font-title text-2xl">{levelText(point)}</b> <span className="text-muted">{point.title}</span></p>
            <Plot label="Evolução de nível" buckets={buckets} selected={selected} onSelect={setPicked} height={170} valueText={levelText}><LevelLine buckets={buckets} selected={selected} /></Plot>
          </div>
        </section>
      </div>
      <section>
        <h2 className="mb-1.5 text-[26px]">Atributos</h2>
        <p className="mb-4 text-muted">Do que mais cresceu ao que menos cresceu, na mesma escala.</p>
        <AttributeTrends evolution={evolution} selected={selected} />
      </section>
      <section>
        <h2 className="mb-1.5 text-[26px]">Taxa de conclusão</h2>
        {all.expected === 0 ? <p className="text-muted">Aparece quando você tiver missões que se repetem e já passaram do primeiro período.</p> : (
          <>
            <p className="mb-4 text-muted">Só missões que se repetem. O dia, a semana e o mês atuais entram depois de concluídos.</p>
            <div className="grid max-w-xl gap-4">
              {(['daily', 'weekly', 'monthly'] as const).filter((id) => rates[id].expected > 0).map((id) => (
                <div key={id}>
                  <div className="mb-1.5 flex justify-between"><b>{RATE_LABELS[id]}</b><span>{format(rates[id].done)} de {format(rates[id].expected)}</span></div>
                  <ProgressBar thin value={rates[id].done / rates[id].expected} label={`Taxa de conclusão: ${RATE_LABELS[id]}`} color="var(--color-bone)" />
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center underline underline-offset-4">Ver números em tabela</summary>
        <table className="mt-2 w-full max-w-xl text-right">
          <thead><tr className="border-b border-line"><th className="py-2 text-left">Período</th><th>XP</th><th>Missões</th><th>Nível</th></tr></thead>
          <tbody>{[...buckets].reverse().map((b) => <tr key={b.from} className="border-b border-raised"><th className="py-2 text-left font-normal">{b.title}</th><td>{format(b.xp)}</td><td>{format(b.quests)}</td><td>{Math.floor(b.level)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}

const Kpi = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col-reverse justify-end"><dt className="leading-tight text-muted">{label}</dt><dd className="font-title text-[40px] leading-none font-semibold">{value}</dd></div>
)
