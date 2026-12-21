import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { faltan, hora, nombreDia } from '../../compartido/fechas'
import { plural, precio } from '../../compartido/formato'
import { useAhora, useDatos } from '../../compartido/hooks'
import type { Catalogo, Turno } from '../../compartido/tipos'
import Cargando from '../dashboard/cargando'
import { Encabezado, Problema } from '../dashboard/piezas'
import DetalleTurno, { type ModoDetalle } from './detalleturno'
import NuevoTurno from './nuevoturno'
import VinoONoVino from './vinoonovino'

const VISTAS = [
  { valor: 'proximos', texto: 'Próximos', vacio: 'No hay turnos por venir.' },
  { valor: 'sinCerrar', texto: 'Sin cerrar', vacio: '¡Al día! No queda ningún turno por cerrar.' },
  { valor: 'completado', texto: 'Atendidos', vacio: 'Todavía no hay turnos atendidos.' },
  { valor: 'ausente', texto: 'No vinieron', vacio: 'Nadie faltó. ¡Bien!' },
  { valor: 'cancelado', texto: 'Cancelados', vacio: 'No hay turnos cancelados.' },
] as const

interface Resultado {
  turnos: Turno[]
  conteos: Record<(typeof VISTAS)[number]['valor'], number>
  porPagina: number
}

// Los turnos ya vienen ordenados: se juntan los del mismo día
function porDia(turnos: Turno[]): [string, Turno[]][] {
  const dias = new Map<string, Turno[]>()
  for (const t of turnos) {
    const dia = t.inicio.slice(0, 10)
    dias.set(dia, [...(dias.get(dia) ?? []), t])
  }
  return [...dias]
}

function Turnos() {
  const momento = useAhora()
  const [parametros] = useSearchParams() // la agenda enlaza a ?vista=sinCerrar
  const [vista, setVista] = useState(() => VISTAS.find((v) => v.valor === parametros.get('vista')) ?? VISTAS[0])
  const [texto, setTexto] = useState('')
  const [buscado, setBuscado] = useState('') // "texto", cuando dejás de escribir
  const [barberoId, setBarberoId] = useState('')
  const [fecha, setFecha] = useState('')
  const [pagina, setPagina] = useState(0)
  const [abierto, setAbierto] = useState<{ turno: Turno; modo: ModoDetalle } | null>(null)
  const [anotando, setAnotando] = useState(false)

  useEffect(() => {
    const espera = setTimeout(() => { setBuscado(texto.trim()); setPagina(0) }, 250)
    return () => clearTimeout(espera)
  }, [texto])

  const consulta = new URLSearchParams({ vista: vista.valor, texto: buscado, barberoId, fecha, pagina: String(pagina) })
  const { datos, error, recargar } = useDatos<Resultado>(`/panel/turnos/buscar?${consulta}`)
  const { datos: catalogo, error: errorCatalogo, recargar: recargarCatalogo } = useDatos<Catalogo>('/catalogo')

  // Los números de las pestañas se mantienen mientras carga la siguiente
  const [conteos, setConteos] = useState<Resultado['conteos'] | null>(null)
  if (datos && datos.conteos !== conteos) setConteos(datos.conteos)

  const filtrando = !!(texto || barberoId || fecha)
  const limpiar = () => { setTexto(''); setBuscado(''); setBarberoId(''); setFecha(''); setPagina(0) }
  const total = datos?.conteos[vista.valor] ?? 0
  const paginas = datos ? Math.max(1, Math.ceil(total / datos.porPagina)) : 1

  // Si se cierra el último turno de la página, vuelve a la anterior
  if (datos && pagina > 0 && pagina >= paginas) setPagina(paginas - 1)

  return (
    <>
      <Encabezado etiqueta="Todos los turnos" titulo="Turnos" ayuda="Buscá un turno o anotá a alguien que llamó o entró sin reservar.">
        <button type="button" className="boton" disabled={!catalogo} onClick={() => setAnotando(true)}>+ Anotar turno</button>
      </Encabezado>

      <div className="filtros">
        <input type="search" value={texto} maxLength={100} onChange={(e) => setTexto(e.target.value)}
          placeholder="Nombre, teléfono o N° de ticket" aria-label="Buscar turno" />
        <select value={barberoId} aria-label="Barbero" onChange={(e) => { setBarberoId(e.target.value); setPagina(0) }}>
          <option value="">Todos los barberos</option>
          {catalogo?.barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </select>
        <input type="date" value={fecha} aria-label="Día" onChange={(e) => { setFecha(e.target.value); setPagina(0) }} />
        {filtrando && <button type="button" className="enlace-peligro" onClick={limpiar}>Quitar filtros</button>}
      </div>

      <div className="pestanas" role="group" aria-label="Qué turnos ver">
        {VISTAS.map((v) => (
          <button key={v.valor} type="button" aria-pressed={v === vista} onClick={() => { setVista(v); setPagina(0) }}
            data-atencion={(v.valor === 'sinCerrar' && !!conteos?.sinCerrar) || undefined}>
            {v.texto} <span className="pestanas__cuenta">{conteos?.[v.valor] ?? ''}</span>
          </button>
        ))}
      </div>

      {(error || errorCatalogo) && (
        <Problema mensaje={error || errorCatalogo} reintentar={() => { void recargar(); void recargarCatalogo() }} />
      )}
      {!datos && !error && <Cargando />}

      {datos?.turnos.length === 0 && (
        <div className="vacio">
          <p>{filtrando ? `Nada en «${vista.texto}» con esos filtros.` : vista.vacio}</p>
          {filtrando
            ? <button type="button" className="boton boton--secundario" onClick={limpiar}>Quitar filtros</button>
            : vista.valor === 'proximos' && <button type="button" className="boton" disabled={!catalogo} onClick={() => setAnotando(true)}>Anotar el primero</button>}
        </div>
      )}

      {datos && datos.turnos.length > 0 && (
        <div className="dias" key={consulta.toString()}>
          {porDia(datos.turnos).map(([dia, turnos]) => (
            <section key={dia}>
              <h3 className="dias__titulo">{nombreDia(dia)}</h3>
              <ul className="lista" role="list">
                {turnos.map((t) => (
                  <li key={t.id} className="fila">
                    <time className="fila__hora" dateTime={t.inicio}>{hora(t.inicio)}</time>
                    <span className="fila__texto">
                      <strong>{t.cliente}</strong>
                      <small>{t.servicio} con {t.barbero} · {precio(t.precio)}</small>
                    </span>
                    {vista.valor === 'proximos' && dia === momento.slice(0, 10) && (
                      <span className="insignia insignia--confirmado">{t.inicio <= momento ? 'En curso' : faltan(t.inicio, momento)}</span>
                    )}
                    <div className="acciones">
                      {vista.valor === 'sinCerrar' && <VinoONoVino turno={t} alCambiar={recargar} />}
                      {vista.valor === 'proximos' && (
                        <button type="button" className="boton boton--chico boton--secundario" disabled={!catalogo}
                          aria-label={`Mover el turno de ${t.cliente}`} onClick={() => setAbierto({ turno: t, modo: 'mover' })}>Mover</button>
                      )}
                      <button type="button" className="boton boton--chico boton--secundario" disabled={!catalogo}
                        aria-label={`Ver el turno de ${t.cliente}`} onClick={() => setAbierto({ turno: t, modo: 'ver' })}>Ver</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {paginas > 1 && (
        <nav className="paginas" aria-label="Páginas">
          <button type="button" className="boton boton--chico boton--secundario" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>← Anterior</button>
          <span>{pagina + 1} de {paginas} · {plural(total, 'turno', 'turnos')}</span>
          <button type="button" className="boton boton--chico boton--secundario" disabled={pagina + 1 >= paginas} onClick={() => setPagina(pagina + 1)}>Siguiente →</button>
        </nav>
      )}

      {abierto && catalogo && (
        <DetalleTurno turno={abierto.turno} modoInicial={abierto.modo} catalogo={catalogo} cerrar={() => setAbierto(null)} alCambiar={recargar} />
      )}
      {anotando && catalogo && (
        <NuevoTurno catalogo={catalogo} previo={{ fecha: fecha || undefined, barberoId: Number(barberoId) || undefined }}
          cerrar={() => setAnotando(false)} alGuardar={recargar} />
      )}
    </>
  )
}

export default Turnos
