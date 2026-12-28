export const Coin = () => <i className="size-3 shrink-0 rotate-45 bg-gold" aria-hidden="true" />

export function Purse({ coins }: { coins: number }) {
  return (
    <span className="hex inline-flex h-11 items-center gap-2 bg-wine/85 px-3.5 font-bold">
      <Coin />{coins.toLocaleString('pt-BR')}<span className="sr-only"> moedas</span>
    </span>
  )
}
