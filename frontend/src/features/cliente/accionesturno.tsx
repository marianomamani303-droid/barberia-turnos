import { useState } from 'react'
import { pedir } from '../../compartido/api'
import { fechaLarga, hora, minutosEntre } from '../../compartido/fechas'
import { useAhora } from '../../compartido/hooks'
import type { Reglas, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import { Modal } from '../dashboard/piezas'
import SelectorHorario from '../dashboard/selectorhorario'
import { descargarCalendario } from './calendario'

function AccionesTurno({ turno, reglas, alCambiar }: { turno: Turno; reglas: Reglas; alCambiar: () => void }) {
  const [abierto, setAbierto] = useState<'mover' | 'cancelar' | null>(null)
  const [nuevo, setNuevo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const aTiempo = minutosEntre(useAhora(), turno.inicio) >= reglas.horasParaCancelar * 60

  const enviar = async (accion: 'reprogramar' | 'cancelar', cuerpo: unknown, mensaje: string) => {
    setGuardando(true)
    try {
      await pedir(`/turnos/${turno.id}/${accion}`, 'PATCH', cuerpo)
      avisar(mensaje)
      setAbierto(null)
      alCambiar()
    } catch (e) {
      avisar((e as Error).message, 'error')
      setNuevo('')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="acciones">
      <button type="button" className="boton boton--chico boton--secundario" onClick={() => descargarCalendario(turno)}>
        Agregar al calendario
      </button>
      {aTiempo ? (
        <>
          <button type="button" className="boton boton--chico boton--secundario" onClick={() => { setNuevo(''); setAbierto('mover') }}>
            Reprogramar
          </button>
          <button type="button" className="enlace-peligro" onClick={() => setAbierto('cancelar')}>Cancelar turno</button>
        </>
      ) : (
        <small className="suave">
          Faltan menos de {reglas.horasParaCancelar} horas: para cambiarlo, hablá con la barbería.
        </small>
      )}

      {abierto === 'mover' && (
        <Modal titulo="Reprogramar" cerrar={() => setAbierto(null)}>
          <p className="suave">{turno.servicio} con {turno.barbero}</p>
          <SelectorHorario reglas={reglas} consulta={`turnoId=${turno.id}`} elegido={nuevo} elegir={setNuevo} />
          <button
            type="button"
            className="boton"
            disabled={!nuevo || guardando}
            onClick={() => enviar('reprogramar', { inicio: nuevo }, `Listo: ${fechaLarga(nuevo)} a las ${hora(nuevo)}`)}
          >
            {nuevo ? `Cambiar al ${fechaLarga(nuevo)}, ${hora(nuevo)}` : 'Tocá un horario para cambiarlo'}
          </button>
        </Modal>
      )}

      {abierto === 'cancelar' && (
        <Modal titulo="¿Cancelar el turno?" cerrar={() => setAbierto(null)}>
          <p>{turno.servicio} con {turno.barbero}, {fechaLarga(turno.inicio)} a las {hora(turno.inicio)}.</p>
          <div className="acciones">
            <button type="button" className="boton" disabled={guardando} onClick={() => enviar('cancelar', undefined, 'Turno cancelado')}>
              Sí, cancelar
            </button>
            <button type="button" className="boton boton--secundario" onClick={() => setAbierto(null)}>No, lo mantengo</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default AccionesTurno
