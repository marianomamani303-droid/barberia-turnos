import Layout, { type Seccion } from '../dashboard/layout'

const secciones: Seccion[] = [
  { a: '/mi-cuenta', texto: 'Mis turnos', icono: 'inicio' },
  { a: '/mi-cuenta/reservar', texto: 'Reservar', icono: 'mas' },
  { a: '/mi-cuenta/historial', texto: 'Historial', icono: 'historial' },
]

const LayoutCliente = () => <Layout secciones={secciones} etiqueta="Mi cuenta" />

export default LayoutCliente
