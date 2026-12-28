import { useEffect, useState } from 'react'
import { dayKey, type DayKey } from '../domain/days'

/** Dia do jogo, atualizado na virada e quando o app volta à tela. */
export function useToday(dayStartHour: number): DayKey {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return dayKey(new Date(now), dayStartHour)
}
