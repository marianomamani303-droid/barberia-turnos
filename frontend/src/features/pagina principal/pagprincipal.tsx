import HeroIndex from './componentes/heroindex'
import CintaServicios from './componentes/cintaservicios'
import ComoFunciona from './componentes/comofunciona'
import Servicios from './componentes/servicios'
import ReservaFinal from './componentes/reservafinal'
import Pie from './componentes/pie'

function PaginaPrincipal() {
  return (
    <>
    <main>
      <HeroIndex />
      <CintaServicios />
      <ComoFunciona />
      <Servicios />
      <ReservaFinal />
    </main>
    <Pie />
    </>
  )
}

export default PaginaPrincipal
