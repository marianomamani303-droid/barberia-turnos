import { useState } from 'react'
import { pedir } from '../../compartido/api'
import { fechaLarga, hora, nombreDia } from '../../compartido/fechas'
import { precio } from '../../compartido/formato'
import { useAhora } from '../../compartido/hooks'
import type { Catalogo, Estado, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import { Insignia, Modal } from '../dashboard/piezas'
import SelectorHorario from '../dashboard/selectorhorario'
import { marcar } from './marcar'
import VinoONoVino from './vinoonovino'

export type ModoDetalle = 'ver' | 'mover' | 'cancelar'

interface Props {
  turno: Turno
  catalogo: Catalogo
  modoInicial?: ModoDetalle
  cerrar: () => void
  alCambiar: () => void
}

// Todo lo que el jefe puede hacer con un turno, en una sola ventana
function DetalleTurno({ turno, catalogo, modoInicial = 'ver', cerrar, alCambiar }: Props) {
  const momento = useAhora()
  const [modo, setModo] = useState(modoInicial)
  const [barberoId, setBarberoId] = useState(
    catalogo.barberos.some((b) => b.id === turno.barberoId) ? turno.barberoId : catalogo.barberos[0]?.id,
  )
  const [inicio, setInicio] = useState('')
  const [guardando, setGuardando] = useState(false)

  const terminar = () => { cerrar(); alCambiar() }

  const cambiar = async (estado: Estado) => {
    setGuardando(true)
    if (await marcar(turno, estado)) terminar()
    else setGuardando(false)
  }

  const mover = async () => {
    setGuardando(true)
    try {
      const nuevo = await pedir<Turno>(`/panel/turnos/${turno.id}/mover`, 'PATCH', { barberoId, inicio })
      avisar(`${turno.cliente}: ${nombreDia(nuevo.inicio.slice(0, 10))} a las ${hora(nuevo.inicio)} con ${nuevo.barbero}`)
      terminar()
    } catch (e) {
      avisar((e as Error).message, 'error')
      setInicio('')
      setGuardando(false)
    }
  }

  if (modo === 'mover') {
    return (
      <Modal titulo="Mover turno" cerrar={cerrar}>
        <p>
          <strong>{turno.cliente}</strong> · {turno.servicio}<br />
          <span className="suave">Ahora: {fechaLarga(turno.inicio)}, {hora(turno.inicio)}, con {turno.barbero}</span>
        </p>
        <div className="formulario">
          <label>¿Con quién?
            <select value={barberoId} onChange={(e) => setBarberoId(Number(e.target.value))}>
              {catalogo.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          </label>
        </div>
        <SelectorHorario reglas={catalogo.reglas} ruta="/panel/disponibles" fechaInicial={turno.inicio.slice(0, 10)}
          consulta={`turnoId=${turno.id}&barberoId=${barberoId}`} elegido={inicio} elegir={setInicio} />
        <button type="button" className="boton modal__accion" disabled={!inicio || guardando} onClick={mover}>
          {inicio ? `Mover a ${nombreDia(inicio.slice(0, 10)).toLowerCase()}, ${hora(inicio)}` : 'Tocá un horario para moverlo'}
        </button>
      </Modal>
    )
  }

  if (modo === 'cancelar') {
    return (
      <Modal titulo="¿Cancelar el turno?" cerrar={cerrar}>
        <p><strong>{turno.cliente}</strong>, {fechaLarga(turno.inicio)} a las {hora(turno.inicio)} con {turno.barbero}.</p>
        <p className="suave">No se puede deshacer y la app no le avisa: avisale vos.</p>
        <Contacto turno={turno} />
        <div className="acciones">
          <button type="button" className="boton" disabled={guardando} onClick={() => cambiar('cancelado')}>Sí, cancelar</button>
          <button type="button" className="boton boton--secundario" onClick={cerrar}>No, lo mantengo</button>
        </div>
      </Modal>
    )
  }

  const confirmado = turno.estado === 'confirmado'
  return (
    <Modal titulo={turno.cliente} cerrar={cerrar}>
      <Insignia estado={turno.estado} />
      <dl className="ticket__datos">
        <div><dt>Cuándo</dt><dd>{fechaLarga(turno.inicio)}</dd></div>
        <div><dt>Horario</dt><dd>{hora(turno.inicio)} a {hora(turno.fin)}</dd></div>
        <div><dt>Servicio</dt><dd>{turno.servicio}</dd></div>
        <div><dt>Barbero</dt><dd>{turno.barbero}</dd></div>
        <div><dt>Precio</dt><dd>{precio(turno.precio)}</dd></div>
        <div><dt>Ticket</dt><dd>N° {String(turno.id).padStart(4, '0')}</dd></div>
      </dl>
      <Contacto turno={turno} />
      {confirmado && turno.inicio <= momento && <VinoONoVino turno={turno} alCambiar={terminar} />}
      <div className="acciones">
        {confirmado && (
          <>
            <button type="button" className="boton boton--chico boton--secundario" onClick={() => setModo('mover')}>Mover de día u hora</button>
            <button type="button" className="enlace-peligro" onClick={() => setModo('cancelar')}>Cancelar turno</button>
          </>
        )}
        {(turno.estado === 'completado' || turno.estado === 'ausente') && (
          <button type="button" className="boton boton--chico boton--secundario" disabled={guardando} onClick={() => cambiar('confirmado')}>
            Me equivoqué, deshacer
          </button>
        )}
      </div>
    </Modal>
  )
}

function Contacto({ turno }: { turno: Turno }) {
  if (turno.telefono) return <p>Teléfono: <a href={`tel:${turno.telefono.replace(/[^\d+]/g, '')}`}>{turno.telefono}</a></p>
  if (turno.email) return <p>Email: <a href={`mailto:${turno.email}`}>{turno.email}</a></p>
  return <p className="suave">No dejó teléfono.</p>
}

export default DetalleTurno
