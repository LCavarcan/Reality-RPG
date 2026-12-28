import { ChartNoAxesColumn, Castle, ScrollText, ShoppingBag, UserRound, type LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'

const ITEMS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Início', icon: Castle },
  { to: '/missoes', label: 'Missões', icon: ScrollText },
  { to: '/personagem', label: 'Personagem', icon: UserRound },
  { to: '/mercado', label: 'Mercado', icon: ShoppingBag },
  { to: '/cronicas', label: 'Crônicas', icon: ChartNoAxesColumn },
]

export function NavBar() {
  const { pathname } = useLocation()
  // O formulário ocupa a tela toda no celular, para o teclado não disputar espaço.
  const inForm = /^\/(missoes|mercado)\/./.test(pathname)
  return (
    <nav aria-label="Principal" className={`fixed inset-x-0 bottom-0 z-10 border-line bg-[#1f1522] pb-[env(safe-area-inset-bottom)] max-md:border-t md:inset-y-0 md:right-auto md:flex md:w-26 md:flex-col md:justify-center md:gap-4 md:border-r ${inForm ? 'max-md:hidden' : 'flex'}`}>
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className="grid h-18 flex-1 place-content-center justify-items-center gap-1 text-[13px] md:flex-none">
          {({ isActive }) => (
            <>
              <span className={`hex grid h-[34px] w-[52px] place-items-center ${isActive ? 'bg-bone text-wine' : 'text-muted'}`}><Icon size={23} strokeWidth={1.8} aria-hidden="true" /></span>
              <span className={isActive ? 'font-bold' : 'text-muted'}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
