import { useRegisterSW } from 'virtual:pwa-register/react'

const HOUR = 3_600_000

/** Avisa quando há versão nova. Só recarrega quando a pessoa escolhe. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => navigator.onLine && registration.update().catch(() => {})
      setInterval(check, HOUR)
      // No iPhone o app instalado costuma ser retomado, não reaberto.
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
    },
  })
  if (!needRefresh) return null
  return (
    <div role="status" className="cut fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md flex-wrap items-center gap-x-3 bg-bone py-2 pr-2 pl-[18px] font-bold text-wine">
      <span className="flex-1">Há uma versão nova.</span>
      <button className="min-h-11 px-3" onClick={() => setNeedRefresh(false)}>Depois</button>
      <button className="min-h-11 px-3 font-extrabold underline underline-offset-4" onClick={() => void updateServiceWorker(true)}>Atualizar</button>
    </div>
  )
}
