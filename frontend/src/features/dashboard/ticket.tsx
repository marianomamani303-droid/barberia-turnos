import type { ReactNode } from 'react'
import { fechaCorta, hora } from '../../compartido/fechas'
import '../pagina principal/componentes/heroindex.css' // el mismo ticket de la portada

interface Props {
  numero?: number
  inicio?: string
  datos: [string, ReactNode][]
  pie: string
  sello?: string
}

function Ticket({ numero, inicio, datos, pie, sello }: Props) {
  return (
    <article className="ticket ticket--dash">
      <header className="ticket__cabecera">
        <span className="etiqueta">Turno</span>
        <span className="ticket__numero">N° {numero ? String(numero).padStart(4, '0') : '----'}</span>
      </header>
      <time key={inicio} className="ticket__hora ticket__hora--cambia" dateTime={inicio}>
        {inicio?.includes('T') ? hora(inicio) : '--:--'}
      </time>
      <p className="ticket__fecha">{inicio ? fechaCorta(inicio) : 'Elegí día y hora'}</p>
      <dl className="ticket__datos">
        {datos.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{valor ?? '—'}</dd>
          </div>
        ))}
      </dl>
      <div className="ticket__corte" aria-hidden="true" />
      <footer className="ticket__pie">
        <div className="ticket__barras" aria-hidden="true" />
        <span>{pie}</span>
      </footer>
      {sello && <span className="ticket__sello">{sello}</span>}
    </article>
  )
}

export default Ticket
