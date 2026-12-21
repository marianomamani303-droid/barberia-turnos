import { useState } from 'react'
import { pedir } from '../../compartido/api'
import { hora, nombreDia } from '../../compartido/fechas'
import { precio, simplificar } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Catalogo, Turno } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import { Modal } from '../dashboard/piezas'
import SelectorHorario from '../dashboard/selectorhorario'

interface Props {
  catalogo: Catalogo
  // Lo que ya se sabe, por ejemplo al tocar un hueco de la agenda
  previo?: { barberoId?: number; inicio?: string; fecha?: string }
  cerrar: () => void
  alGuardar: () => void
}

interface Cuenta { id: number; nombre: string; email: string }

function NuevoTurno({ catalogo, previo = {}, cerrar, alGuardar }: Props) {
  const { datos: cuentas } = useDatos<Cuenta[]>('/panel/clientes')
  const [nombre, setNombre] = useState('')
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [telefono, setTelefono] = useState('')
  const [servicioId, setServicioId] = useState(0)
  const [barberoId, setBarberoId] = useState(previo.barberoId ?? 0)
  const [inicio, setInicio] = useState(previo.inicio ?? '')
  const [guardando, setGuardando] = useState(false)

  const buscado = simplificar(nombre.trim())
  const sugeridas = cuenta || buscado.length < 2
    ? []
    : (cuentas ?? []).filter((c) => simplificar(`${c.nombre} ${c.email}`).includes(buscado)).slice(0, 4)

  const falta =
    nombre.trim().length < 2 ? 'el nombre' : !servicioId ? 'el servicio' : !barberoId ? 'el barbero' : !inicio ? 'el horario' : ''

  const guardar = async () => {
    setGuardando(true)
    try {
      const quien = cuenta ? { clienteId: cuenta.id } : { nombre, telefono }
      const t = await pedir<Turno>('/panel/turnos', 'POST', { ...quien, servicioId, barberoId, inicio })
      avisar(`Anotado: ${t.cliente}, ${nombreDia(t.inicio.slice(0, 10)).toLowerCase()} a las ${hora(t.inicio)}`)
      cerrar()
      alGuardar()
    } catch (e) {
      avisar((e as Error).message, 'error')
      setInicio('')
      setGuardando(false)
    }
  }

  return (
    <Modal titulo="Anotar turno" cerrar={cerrar}>
      <div className="formulario">
        <div className="buscador-cliente">
          <label>¿Quién viene?
            <input value={nombre} data-enfocar maxLength={100} placeholder="Escribí su nombre" autoComplete="off"
              onChange={(e) => { setNombre(e.target.value); setCuenta(null) }} />
          </label>
          {sugeridas.length > 0 && (
            <ul className="sugerencias" role="list" aria-label="Clientes con cuenta">
              {sugeridas.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => { setCuenta(c); setNombre(c.nombre) }}>
                    <strong>{c.nombre}</strong> <small>{c.email}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {cuenta && <small className="exito">✓ Tiene cuenta: va a ver el turno en su celular.</small>}
        </div>

        {!cuenta && nombre.trim().length >= 2 && (
          <label>Teléfono (opcional)
            <input type="tel" value={telefono} maxLength={30} onChange={(e) => setTelefono(e.target.value)} placeholder="Para avisarle si cambia algo" />
          </label>
        )}

        <div className="formulario__par">
          <label>¿Qué se hace?
            <select value={servicioId} onChange={(e) => setServicioId(Number(e.target.value))}>
              <option value={0} disabled>Elegí</option>
              {catalogo.servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre} · {precio(s.precio)}</option>)}
            </select>
          </label>
          <label>¿Con quién?
            <select value={barberoId} onChange={(e) => setBarberoId(Number(e.target.value))}>
              <option value={0} disabled>Elegí</option>
              {catalogo.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          </label>
        </div>
      </div>

      {servicioId > 0 && barberoId > 0 ? (
        <SelectorHorario reglas={catalogo.reglas} ruta="/panel/disponibles" fechaInicial={previo.fecha}
          consulta={`servicioId=${servicioId}&barberoId=${barberoId}${cuenta ? `&clienteId=${cuenta.id}` : ''}`}
          elegido={inicio} elegir={setInicio} />
      ) : (
        <p className="suave">
          {inicio ? `Horario: ${nombreDia(inicio.slice(0, 10)).toLowerCase()} a las ${hora(inicio)}.` : 'Elegí servicio y barbero para ver los horarios libres.'}
        </p>
      )}

      <button type="button" className="boton modal__accion" disabled={!!falta || guardando} onClick={guardar}>
        {falta ? `Falta ${falta}` : `Anotar para ${nombreDia(inicio.slice(0, 10)).toLowerCase()}, ${hora(inicio)}`}
      </button>
    </Modal>
  )
}

export default NuevoTurno
