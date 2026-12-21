import { useState } from 'react'
import { fechaCorta, fechaLarga, hora } from '../../compartido/fechas'
import { plural, precio, simplificar } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Turno } from '../../compartido/tipos'
import Cargando from '../dashboard/cargando'
import { Encabezado, Insignia, Modal, Problema } from '../dashboard/piezas'

interface Cliente {
  id: number
  nombre: string
  email: string
  visitas: number
  gastado: number
  ausencias: number
  cancelados: number
  ultimaVisita: string | null
}

function Clientes() {
  const { datos: clientes, error, recargar } = useDatos<Cliente[]>('/panel/clientes')
  const [busqueda, setBusqueda] = useState('')
  const [abierto, setAbierto] = useState<Cliente | null>(null)

  if (error) return <Problema mensaje={error} reintentar={recargar} />
  if (!clientes) return <Cargando />
  const visibles = clientes.filter((c) => simplificar(`${c.nombre} ${c.email}`).includes(simplificar(busqueda.trim())))

  return (
    <>
      <Encabezado etiqueta={plural(clientes.length, 'cuenta registrada', 'cuentas registradas')} titulo="Clientes"
        ayuda="Tocá Historial para ver todo lo que se hizo cada uno.">
        <input type="search" placeholder="Buscar por nombre o email" aria-label="Buscar cliente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </Encabezado>
      {visibles.length === 0 ? (
        <p className="vacio">{clientes.length ? 'Nadie coincide con esa búsqueda.' : 'Todavía no se registró ningún cliente.'}</p>
      ) : (
        <ul className="lista" role="list">
          {visibles.map((c) => (
            <li key={c.id} className="fila">
              <span className="opcion__inicial" aria-hidden="true">{c.nombre.charAt(0)}</span>
              <span className="fila__texto">
                <strong>{c.nombre}</strong>
                <small>{c.ultimaVisita ? `Última visita: ${fechaCorta(c.ultimaVisita)}` : 'Todavía no vino'}</small>
              </span>
              {c.ausencias > 0 && <span className="insignia insignia--ausente">! {plural(c.ausencias, 'falta', 'faltas')}</span>}
              <span className="fila__precio">{precio(c.gastado)}<small>{plural(c.visitas, 'visita', 'visitas')}</small></span>
              <button type="button" className="boton boton--chico boton--secundario" aria-label={`Ver historial de ${c.nombre}`} onClick={() => setAbierto(c)}>Historial</button>
            </li>
          ))}
        </ul>
      )}
      {abierto && (
        <Modal titulo={abierto.nombre} cerrar={() => setAbierto(null)}>
          <p className="suave">{abierto.email}</p>
          <p>
            {plural(abierto.visitas, 'visita', 'visitas')}, {plural(abierto.ausencias, 'falta', 'faltas')} y{' '}
            {plural(abierto.cancelados, 'cancelado', 'cancelados')}. Gastó {precio(abierto.gastado)}.
          </p>
          <TurnosCliente id={abierto.id} />
        </Modal>
      )}
    </>
  )
}

function TurnosCliente({ id }: { id: number }) {
  const { datos: turnos, error, recargar } = useDatos<Turno[]>(`/panel/clientes/${id}/turnos`)
  if (error) return <Problema mensaje={error} reintentar={recargar} />
  if (!turnos) return <Cargando />
  if (turnos.length === 0) return <p className="vacio">No reservó ningún turno todavía.</p>
  return (
    <ul className="lista" role="list">
      {turnos.map((t) => (
        <li key={t.id} className="fila">
          <span className="fila__texto">
            <strong>{t.servicio} con {t.barbero}</strong>
            <small>{fechaLarga(t.inicio)}, {hora(t.inicio)}</small>
          </span>
          <Insignia estado={t.estado} />
        </li>
      ))}
    </ul>
  )
}

export default Clientes
