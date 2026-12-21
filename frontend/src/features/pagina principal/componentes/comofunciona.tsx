import './comofunciona.css'

const pasos = [
  {
    titulo: 'Creá tu cuenta',
    texto: 'Te registrás una sola vez y listo. Tus turnos quedan guardados ahí.',
  },
  {
    titulo: 'Elegí día y hora',
    texto: 'Mirá los horarios libres, elegí barbero y servicio, y confirmá.',
  },
  {
    titulo: 'Llegá y sentate',
    texto: 'Sin filas ni esperas. Si no podés ir, lo cancelás desde tu cuenta.',
  },
]

function ComoFunciona() {
  return (
    <section className="pasos contenedor">
      <div className="pasos__encabezado">
        <span className="etiqueta">Cómo funciona</span>
        <h2>Tres pasos y estás</h2>
      </div>

      <ol className="pasos__lista" role="list">
        {pasos.map((paso, i) => (
          <li key={paso.titulo} className="paso">
            <span className="paso__numero">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="paso__titulo">{paso.titulo}</h3>
            <p className="paso__texto">{paso.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default ComoFunciona
