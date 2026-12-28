import { ATTRIBUTE_IDS, ATTRIBUTES } from '../../domain/attributes'
import { levelFromXp } from '../../domain/leveling'
import type { Totals } from '../../domain/progress'

const RADIUS = 92
const MIN_SCALE = 5

export function Radar({ now, before }: { now: Totals['attributes']; before: Totals['attributes'] | null }) {
  const level = (totals: Totals['attributes'], i: number) => levelFromXp(totals[ATTRIBUTE_IDS[i]!], 'attribute').level
  const max = Math.max(MIN_SCALE, ...ATTRIBUTE_IDS.map((_, i) => level(now, i)))
  const point = (i: number, value: number) => {
    const angle = (i * Math.PI) / 3 - Math.PI / 2
    const r = (value / max) * RADIUS
    return [170 + r * Math.cos(angle), 130 + r * Math.sin(angle)] as const
  }
  const polygon = (value: (i: number) => number) => ATTRIBUTE_IDS.map((_, i) => point(i, value(i)).map((n) => n.toFixed(1)).join(',')).join(' ')
  return (
    <figure className="card">
      <svg viewBox="-14 0 368 260" className="mx-auto block w-full max-w-md" role="img" aria-label={`Níveis: ${ATTRIBUTE_IDS.map((id, i) => `${ATTRIBUTES[id]} ${level(now, i)}`).join(', ')}`}>
        {[1 / 3, 2 / 3, 1].map((k) => <polygon key={k} points={polygon(() => max * k)} fill="none" stroke="var(--color-line)" />)}
        {before && <polygon points={polygon((i) => level(before, i))} fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeDasharray="4 4" />}
        <polygon points={polygon((i) => level(now, i))} fill="#ff7a5c40" stroke="var(--color-ember)" strokeWidth="2" />
        {ATTRIBUTE_IDS.map((id, i) => {
          const [x, y] = point(i, level(now, i))
          const [tx, ty] = point(i, max * 1.12)
          return (
            <g key={id}>
              <circle cx={x} cy={y} r="5" fill="var(--color-ember)" stroke="var(--color-panel)" strokeWidth="2" />
              <text x={tx} y={ty + (i === 3 ? 10 : 4)} textAnchor={i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end'} fill="var(--color-ink)" fontSize="15">{ATTRIBUTES[id]}</text>
            </g>
          )
        })}
      </svg>
      <figcaption className="text-center text-[15px] text-muted">{before ? 'Linha cheia: hoje. Tracejada: há 28 dias.' : 'Em 28 dias, você verá aqui a comparação com hoje.'}</figcaption>
    </figure>
  )
}
