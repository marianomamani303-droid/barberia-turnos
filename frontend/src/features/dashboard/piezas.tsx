import { useEffect, useRef, type ReactNode } from 'react'
import { useConteo } from '../../compartido/hooks'
import type { Estado } from '../../compartido/tipos'

// ayuda: una frase que dice qué se puede hacer en esa pantalla
export function Encabezado({ etiqueta, titulo, ayuda, children }: {
  etiqueta: string
  titulo: string
  ayuda?: string
  children?: ReactNode
}) {
  // El nombre de la pantalla también va en la pestaña del navegador
  useEffect(() => {
    const anterior = document.title
    document.title = `${titulo} · Barbería turnos`
    return () => { document.title = anterior }
  }, [titulo])

  return (
    <header className="encabezado">
      <div>
        <span className="etiqueta">{etiqueta}</span>
        <h1>{titulo}</h1>
        {ayuda && <p className="encabezado__ayuda">{ayuda}</p>}
      </div>
      {children && <div className="encabezado__acciones">{children}</div>}
    </header>
  )
}

export function Problema({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return (
    <div className="vacio" role="alert">
      <p>{mensaje}</p>
      <button type="button" className="boton boton--secundario" onClick={reintentar}>Reintentar</button>
    </div>
  )
}

const TEXTO_ESTADO: Record<Estado, string> = {
  confirmado: 'Confirmado',
  completado: 'Atendido',
  ausente: 'Ausente',
  cancelado: 'Cancelado',
}
const SIGNO_ESTADO: Record<Estado, string> = { confirmado: '●', completado: '✓', ausente: '!', cancelado: '✕' }

export function Insignia({ estado }: { estado: Estado }) {
  return (
    <span className={`insignia insignia--${estado}`}>
      <span aria-hidden="true">{SIGNO_ESTADO[estado]}</span> {TEXTO_ESTADO[estado]}
    </span>
  )
}

export function Dato({ titulo, valor, formato = String, detalle, destacado = false }: {
  titulo: string
  valor: number
  formato?: (n: number) => string
  detalle?: ReactNode
  destacado?: boolean
}) {
  const visible = useConteo(valor)
  return (
    <article className={`dato ${destacado ? 'dato--destacado' : ''}`}>
      <span className="dato__titulo">{titulo}</span>
      <strong className="dato__valor">{formato(visible)}</strong>
      {detalle && <span className="dato__detalle">{detalle}</span>}
    </article>
  )
}

// Ventana sobre la página. El cursor arranca en el campo con data-enfocar. Se cierra con Escape, con la X o tocando afuera.
export function Modal({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialogo = ref.current
    dialogo?.showModal()
    dialogo?.querySelector<HTMLElement>('[data-enfocar]')?.focus()
    return () => dialogo?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={titulo}
      onCancel={(e) => { e.preventDefault(); cerrar() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar() }}
    >
      <div className="modal__caja">
        <header className="modal__cabecera">
          <h2>{titulo}</h2>
          <button type="button" className="modal__cerrar" onClick={cerrar} aria-label="Cerrar">✕</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
