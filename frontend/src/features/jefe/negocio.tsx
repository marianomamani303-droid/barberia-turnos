import { useState, type FormEvent } from 'react'
import { pedir } from '../../compartido/api'
import { precio } from '../../compartido/formato'
import { useDatos } from '../../compartido/hooks'
import type { Barbero, Servicio } from '../../compartido/tipos'
import { avisar } from '../dashboard/avisar'
import Cargando from '../dashboard/cargando'
import { Encabezado, Modal, Problema } from '../dashboard/piezas'

type Edicion =
  | { tipo: 'servicios'; datos: Partial<Servicio> }
  | { tipo: 'barberos'; datos: Partial<Barbero> }

function Negocio() {
  const { datos, error, recargar } = useDatos<{ servicios: Servicio[]; barberos: Barbero[] }>('/panel/catalogo')
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [problema, setProblema] = useState('')

  const abrir = (nueva: Edicion) => { setProblema(''); setEdicion(nueva) }

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!edicion) return
    const campos = new FormData(e.currentTarget)
    const comun = { nombre: campos.get('nombre'), activo: campos.has('activo') }
    const cuerpo = edicion.tipo === 'servicios'
      ? { ...comun, duracion: Number(campos.get('duracion')), precio: Number(campos.get('precio')) }
      : { ...comun, especialidad: campos.get('especialidad') }
    const { id } = edicion.datos

    setProblema('')
    setGuardando(true)
    try {
      await pedir(`/panel/${edicion.tipo}${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', cuerpo)
      avisar('Cambios guardados')
      setEdicion(null)
      void recargar()
    } catch (err) {
      setProblema((err as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  if (error && !datos) return <Problema mensaje={error} reintentar={recargar} />
  if (!datos) return <Cargando />

  return (
    <>
      <Encabezado etiqueta="Lo que ven tus clientes" titulo="Servicios"
        ayuda="Tocá Editar para cambiar un precio. El cambio se ve al instante en la web." />
      <div className="negocio">
        <section className="bloque">
          <header className="bloque__cabecera">
            <h3>La carta</h3>
            <button type="button" className="boton boton--chico" onClick={() => abrir({ tipo: 'servicios', datos: { activo: true } })}>+ Servicio</button>
          </header>
          <ul className="lista" role="list">
            {datos.servicios.map((s) => (
              <li key={s.id} className="fila" data-inactivo={!s.activo || undefined}>
                <span className="fila__texto"><strong>{s.nombre}</strong><small>{s.duracion} min{!s.activo && ' · Desactivado'}</small></span>
                <span className="fila__precio">{precio(s.precio)}</span>
                <button type="button" className="boton boton--chico boton--secundario" aria-label={`Editar ${s.nombre}`} onClick={() => abrir({ tipo: 'servicios', datos: s })}>Editar</button>
              </li>
            ))}
          </ul>
        </section>

        <section className="bloque">
          <header className="bloque__cabecera">
            <h3>El equipo</h3>
            <button type="button" className="boton boton--chico" onClick={() => abrir({ tipo: 'barberos', datos: { activo: true } })}>+ Barbero</button>
          </header>
          <ul className="lista" role="list">
            {datos.barberos.map((b) => (
              <li key={b.id} className="fila" data-inactivo={!b.activo || undefined}>
                <span className="opcion__inicial" aria-hidden="true">{b.nombre.charAt(0)}</span>
                <span className="fila__texto"><strong>{b.nombre}</strong><small>{[b.especialidad, !b.activo && 'Desactivado'].filter(Boolean).join(' · ')}</small></span>
                <button type="button" className="boton boton--chico boton--secundario" aria-label={`Editar ${b.nombre}`} onClick={() => abrir({ tipo: 'barberos', datos: b })}>Editar</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {edicion && (
        <Modal
          titulo={`${edicion.datos.id ? 'Editar' : 'Nuevo'} ${edicion.tipo === 'servicios' ? 'servicio' : 'barbero'}`}
          cerrar={() => setEdicion(null)}
        >
          <form className="formulario" onSubmit={guardar}>
            <label>Nombre
              <input name="nombre" defaultValue={edicion.datos.nombre} required minLength={2} maxLength={edicion.tipo === 'servicios' ? 80 : 60} />
            </label>
            {edicion.tipo === 'servicios' ? (
              <div className="formulario__par">
                <label>Minutos
                  <input name="duracion" type="number" min={5} max={240} defaultValue={edicion.datos.duracion} required />
                </label>
                <label>Precio en pesos
                  <input name="precio" type="number" min={0} max={10000000} defaultValue={edicion.datos.precio} required />
                </label>
              </div>
            ) : (
              <label>Especialidad (opcional)
                <input name="especialidad" defaultValue={edicion.datos.especialidad} maxLength={80} />
              </label>
            )}
            <label className="formulario__activo">
              <input name="activo" type="checkbox" defaultChecked={edicion.datos.activo} /> Se puede reservar
            </label>
            <small className="suave">Los turnos ya reservados no cambian de precio ni de duración.</small>
            {problema && <p className="form-error" role="alert">{problema}</p>}
            <button type="submit" className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          </form>
        </Modal>
      )}
    </>
  )
}

export default Negocio
