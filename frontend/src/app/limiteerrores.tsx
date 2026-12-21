import { Component, type ReactNode } from 'react'

// Si algo se rompe al dibujar la página, muestra una salida en vez de una pantalla vacía
class LimiteErrores extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <main className="contenedor" style={{ display: 'grid', placeContent: 'center', justifyItems: 'center', gap: '1.5rem', minHeight: '100dvh', textAlign: 'center' }}>
        <h1>Algo se cortó mal</h1>
        <p>Tus turnos están a salvo. Recargá la página para seguir.</p>
        <button type="button" className="boton" onClick={() => location.reload()}>Recargar</button>
      </main>
    )
  }
}

export default LimiteErrores
