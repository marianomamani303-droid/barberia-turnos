import { useState } from 'react'
import type { Turno } from '../../compartido/tipos'
import { marcar } from './marcar'

// Los dos botones con los que se cierra un turno
function VinoONoVino({ turno, alCambiar }: { turno: Turno; alCambiar: () => void }) {
  const [guardando, setGuardando] = useState(false)

  const cerrar = async (estado: 'completado' | 'ausente') => {
    setGuardando(true)
    await marcar(turno, estado)
    setGuardando(false)
    alCambiar()
  }

  return (
    <div className="acciones">
      <button type="button" className="boton boton--chico" disabled={guardando} onClick={() => cerrar('completado')}
        aria-label={`${turno.cliente} vino y pagó`}>✓ Vino y pagó</button>
      <button type="button" className="boton boton--chico boton--secundario" disabled={guardando} onClick={() => cerrar('ausente')}
        aria-label={`${turno.cliente} no vino`}>No vino</button>
    </div>
  )
}

export default VinoONoVino
