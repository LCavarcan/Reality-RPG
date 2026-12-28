import { isInstalled, isIos } from '../app/platform'

export function InstallHint() {
  if (isInstalled()) return null
  return (
    <aside className="card">
      <h2 className="text-xl">Instale o app primeiro</h2>
      <p className="mt-1.5 text-muted">
        {isIos()
          ? 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. Depois abra pelo ícone: o app instalado guarda os dados separados do Safari.'
          : 'No menu do navegador, escolha “Instalar app”. Assim ele abre em tela cheia e funciona sem internet.'}
      </p>
    </aside>
  )
}
