import { useState } from 'react'
import { addDays, parseDay, type DayKey } from '../../domain/days'

const HEIGHT = 84

/** XP dos últimos sete dias. Tocar em uma barra mostra o valor. */
export function WeekChart({ today, xpByDay }: { today: DayKey; xpByDay: Map<DayKey, number> }) {
  const [selected, setSelected] = useState<DayKey | null>(null)
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const values = days.map((day) => xpByDay.get(day) ?? 0)
  const max = Math.max(1, ...values)
  const shown = selected && days.includes(selected) ? selected : today
  return (
    <div className="card flex gap-0.5">
      {days.map((day, i) => {
        const date = parseDay(day)
        const on = day === shown
        return (
          <button key={day} className="flex flex-1 flex-col items-center justify-end text-[13px]" aria-pressed={on} aria-label={`${date.toLocaleDateString('pt-BR', { weekday: 'long' })}: ${values[i]} XP`} onClick={() => setSelected(day)}>
            <span className={`font-bold ${on ? '' : 'invisible'}`}>{values[i]}</span>
            <i className={`w-6 rounded-t bg-ember transition-[height] duration-700 ${on ? '' : 'opacity-55'}`} style={{ height: values[i] ? Math.max(3, (values[i]! / max) * HEIGHT) : 0 }} />
            <span className={`w-full border-t border-line pt-1.5 ${on ? 'font-bold' : 'text-muted'}`}>{day === today ? 'Hoje' : date.toLocaleDateString('pt-BR', { weekday: 'narrow' })}</span>
          </button>
        )
      })}
    </div>
  )
}
