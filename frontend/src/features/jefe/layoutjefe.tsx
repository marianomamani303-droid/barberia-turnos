import Layout, { type Seccion } from '../dashboard/layout'

const secciones: Seccion[] = [
  { a: '/panel', texto: 'Agenda', icono: 'agenda' },
  { a: '/panel/turnos', texto: 'Turnos', icono: 'turnos' },
  { a: '/panel/cierres', texto: 'Cierres', icono: 'cierres' },
  { a: '/panel/estadisticas', texto: 'Ingresos', icono: 'estadisticas' },
  { a: '/panel/negocio', texto: 'Servicios', icono: 'tijera' },
  { a: '/panel/clientes', texto: 'Clientes', icono: 'clientes' },
]

const LayoutJefe = () => <Layout secciones={secciones} etiqueta="Panel del jefe" />

export default LayoutJefe
