import { Component, type ReactNode } from 'react'

/** Um erro de tela nunca deixa a pessoa numa página em branco: os dados continuam no aparelho. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
        <h1 className="text-4xl">Algo saiu do caminho</h1>
        <p className="text-muted">Seus dados continuam salvos neste aparelho.</p>
        <button className="btn" onClick={() => { location.hash = '#/'; location.reload() }}>Recarregar</button>
      </main>
    )
  }
}
