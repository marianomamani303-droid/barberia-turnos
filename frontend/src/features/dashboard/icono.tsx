const trazos = {
  inicio: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6',
  mas: 'M12 5v14M5 12h14',
  historial: 'M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v4l3 2',
  agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  turnos: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  cierres: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2',
  estadisticas: 'M5 20V11M12 20V4M19 20v-6',
  tijera: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.5 7.7 20 19M8.5 16.3 20 5',
  clientes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18.5 14.5A7 7 0 0 1 22 21',
  salir: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
}
export type NombreIcono = keyof typeof trazos

function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={trazos[nombre]} />
    </svg>
  )
}

export default Icono
