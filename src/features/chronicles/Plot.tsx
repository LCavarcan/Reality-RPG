import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { BucketStats } from '../../domain/chronicles'

interface Props {
  label: string
  buckets: BucketStats[]
  selected: number
  onSelect: (index: number) => void
  valueText: (bucket: BucketStats) => string
  height: number
  children: ReactNode
}

/** Área de gráfico: toque ou arraste para ler um ponto; no teclado, use as setas. */
export function Plot({ label, buckets, selected, onSelect, valueText, height, children }: Props) {
  const last = buckets.length - 1
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    onSelect(Math.min(last, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * buckets.length))))
  }
  const key = (e: KeyboardEvent) => {
    const next = { ArrowLeft: selected - 1, ArrowDown: selected - 1, ArrowRight: selected + 1, ArrowUp: selected + 1, Home: 0, End: last }[e.key]
    if (next === undefined) return
    e.preventDefault()
    onSelect(Math.min(last, Math.max(0, next)))
  }
  // Poucos rótulos no eixo, sempre com o último.
  const every = Math.ceil(buckets.length / 7)
  return (
    <div>
      <div
        role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={last} aria-valuenow={selected}
        aria-valuetext={`${buckets[selected]!.title}: ${valueText(buckets[selected]!)}`}
        className="relative cursor-pointer touch-pan-y" style={{ height }}
        onPointerDown={pick} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons > 0) && pick(e)} onKeyDown={key}
      >
        {children}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex text-[13px] text-muted">
        {buckets.map((b, i) => (
          <span key={b.from} className="flex w-0 flex-1 justify-center whitespace-nowrap">{(last - i) % every === 0 ? b.label : ''}</span>
        ))}
      </div>
    </div>
  )
}
