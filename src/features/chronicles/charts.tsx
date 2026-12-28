import { ATTRIBUTE_IDS, ATTRIBUTES, type AttributeId } from '../../domain/attributes'
import type { BucketStats, Evolution } from '../../domain/chronicles'
import { ATTRIBUTE_ICONS } from '../../ui/attributeIcons'

const format = (n: number) => n.toLocaleString('pt-BR')

export function XpBars({ buckets, selected }: { buckets: BucketStats[]; selected: number }) {
  const max = Math.max(1, ...buckets.map((b) => b.xp))
  return (
    <div className="flex h-full items-end gap-0.5 border-b border-line">
      {buckets.map((b, i) => (
        <span key={b.from} className="flex h-full flex-1 items-end justify-center">
          <i className={`w-full max-w-6 rounded-t bg-ember transition-[height] duration-500 ${i === selected ? '' : 'opacity-50'}`} style={{ height: b.xp > 0 ? `max(3px, ${(b.xp / max) * 100}%)` : 0 }} />
        </span>
      ))}
    </div>
  )
}

export function LevelLine({ buckets, selected }: { buckets: BucketStats[]; selected: number }) {
  const low = Math.floor(Math.min(...buckets.map((b) => b.level)))
  const high = Math.max(low + 1, Math.ceil(Math.max(...buckets.map((b) => b.level))))
  const x = (i: number) => ((i + 0.5) / buckets.length) * 100
  const y = (level: number) => 100 - ((level - low) / (high - low)) * 100
  const line = buckets.map((b, i) => `${x(i)},${y(b.level)}`).join(' ')
  const point = buckets[selected]!
  return (
    <div className="relative h-full border-y border-line">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
        <polygon points={`${x(0)},100 ${line} ${x(buckets.length - 1)},100`} fill="#f3e2c71f" />
        <polyline points={line} fill="none" stroke="var(--color-bone)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute top-1 left-0 text-[13px] text-muted">Nível {high}</span>
      <span className="absolute right-0 bottom-1 text-[13px] text-muted">Nível {low}</span>
      <i className="absolute inset-y-0 w-px bg-line" style={{ left: `${x(selected)}%` }} />
      <i className="absolute size-3 -translate-1/2 rounded-full border-2 border-panel bg-bone" style={{ left: `${x(selected)}%`, top: `${y(point.level)}%` }} />
    </div>
  )
}

/** Um gráfico por atributo, todos na mesma escala, do que mais cresceu ao que menos cresceu. */
export function AttributeTrends({ evolution, selected }: { evolution: Evolution; selected: number }) {
  const { buckets, gained } = evolution
  const max = Math.max(1, ...ATTRIBUTE_IDS.map((id) => buckets.at(-1)!.attributes[id]))
  const order = [...ATTRIBUTE_IDS].sort((a, b) => gained[b] - gained[a])
  const x = (i: number) => (buckets.length === 1 ? 50 : (i / (buckets.length - 1)) * 100)
  const y = (id: AttributeId, i: number) => 100 - (Math.max(0, buckets[i]!.attributes[id]) / max) * 100
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3">
      {order.map((id) => {
        const Icon = ATTRIBUTE_ICONS[id]
        const color = `var(--color-${id})`
        return (
          <div key={id}>
            <div className="mb-2.5 flex items-center gap-1.5 font-bold"><Icon size={22} strokeWidth={1.8} color={color} aria-hidden="true" />{ATTRIBUTES[id]}</div>
            <div className="relative mx-1.5 h-14 border-b border-line">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <polyline points={buckets.map((_, i) => `${x(i)},${y(id, i)}`).join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
              <i className="absolute size-2.5 -translate-1/2 rounded-full" style={{ left: `${x(selected)}%`, top: `${y(id, selected)}%`, background: color }} />
            </div>
            <p className="mt-2 text-[15px] text-muted">{format(buckets[selected]!.attributes[id])} XP, <span className="text-ink">+{format(gained[id])}</span> no período</p>
          </div>
        )
      })}
    </div>
  )
}
