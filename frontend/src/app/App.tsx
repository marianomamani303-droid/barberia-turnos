import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router'
import PaginaPrincipal from '../features/pagina principal/pagprincipal'
import Registro from '../features/auth/paginas/registro'
import Login from "../features/auth/paginas/login"
import { RutaProtegida, SoloVisitas } from '../features/auth/componentes/rutaprotegida'
import NoEncontrada from './noencontrada'
import Cargando from '../features/dashboard/cargando'

// Los dashboards se descargan recién cuando alguien entra
const LayoutCliente = lazy(() => import('../features/cliente/layoutcliente'))
const InicioCliente = lazy(() => import('../features/cliente/inicio'))
const Reservar = lazy(() => import('../features/cliente/reservar'))
const Historial = lazy(() => import('../features/cliente/historial'))
const LayoutJefe = lazy(() => import('../features/jefe/layoutjefe'))
const Agenda = lazy(() => import('../features/jefe/agenda'))
const Turnos = lazy(() => import('../features/jefe/turnos'))
const Cierres = lazy(() => import('../features/jefe/cierres'))
const Estadisticas = lazy(() => import('../features/jefe/estadisticas'))
const Negocio = lazy(() => import('../features/jefe/negocio'))
const Clientes = lazy(() => import('../features/jefe/clientes'))

function App() {
  return (
    <Suspense fallback={<Cargando pantalla />}>
      <Routes>
        <Route path="/" element={<PaginaPrincipal />} />

        <Route element={<SoloVisitas />}>
          <Route path='/registro' element={<Registro/>}/>
          <Route path='/login' element={<Login/>}/>
        </Route>

        <Route element={<RutaProtegida rol="cliente" />}>
          <Route path="/mi-cuenta" element={<LayoutCliente />}>
            <Route index element={<InicioCliente />} />
            <Route path="reservar" element={<Reservar />} />
            <Route path="historial" element={<Historial />} />
          </Route>
        </Route>

        <Route element={<RutaProtegida rol="admin" />}>
          <Route path="/panel" element={<LayoutJefe />}>
            <Route index element={<Agenda />} />
            <Route path="turnos" element={<Turnos />} />
            <Route path="cierres" element={<Cierres />} />
            <Route path="estadisticas" element={<Estadisticas />} />
            <Route path="negocio" element={<Negocio />} />
            <Route path="clientes" element={<Clientes />} />
          </Route>
        </Route>

        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </Suspense>
  )
}

export default App
