import { useSearchParams } from 'react-router'

/** Aba guardada no endereço (?aba=), para o botão voltar devolver ao mesmo lugar. */
export function useTab<T extends string>(tabs: Record<T, string>, fallback: T): T {
  const [params] = useSearchParams()
  const current = params.get('aba')
  return current && current in tabs ? (current as T) : fallback
}

export function Tabs<T extends string>({ tabs, current }: { tabs: Record<T, string>; current: T }) {
  const [, setParams] = useSearchParams()
  return (
    <div className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
      {(Object.keys(tabs) as T[]).map((id) => (
        <button key={id} className="chip shrink-0 max-[380px]:px-3" aria-pressed={id === current} onClick={() => setParams({ aba: id }, { replace: true })}>{tabs[id]}</button>
      ))}
    </div>
  )
}
